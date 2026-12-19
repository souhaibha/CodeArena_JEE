package com.codearena.rest;

import com.codearena.dto.ApiErrorDto;
import com.codearena.service.ServiceException;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Path;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExceptionMappersTest {

    @Test
    void serviceExceptionMapperMapsStatusAndErrorBodyToJson() {
        ServiceExceptionMapper mapper = new ServiceExceptionMapper();

        try (Response response = mapper.toResponse(ServiceException.conflict("Cannot delete problem with submissions"))) {
            assertEquals(409, response.getStatus());
            assertEquals(MediaType.APPLICATION_JSON_TYPE, response.getMediaType());
            ApiErrorDto body = assertInstanceOf(ApiErrorDto.class, response.getEntity());
            assertEquals(409, body.status());
            assertEquals("Conflict", body.error());
            assertEquals("Cannot delete problem with submissions", body.message());
            assertTrue(body.violations().isEmpty());
        }

        try (Response notFound = mapper.toResponse(ServiceException.notFound("Problem not found: 99"))) {
            assertEquals(404, notFound.getStatus());
            ApiErrorDto body = assertInstanceOf(ApiErrorDto.class, notFound.getEntity());
            assertEquals("Not Found", body.error());
            assertEquals("Problem not found: 99", body.message());
        }
    }

    @Test
    @SuppressWarnings("unchecked")
    void beanValidationExceptionMapperReturns400WithStructuredFieldViolations() {
        BeanValidationExceptionMapper mapper = new BeanValidationExceptionMapper();

        ConstraintViolation<Object> violation = mock(ConstraintViolation.class);
        Path path = mock(Path.class);
        when(path.toString()).thenReturn("createProblem.req.title");
        when(violation.getPropertyPath()).thenReturn(path);
        when(violation.getMessage()).thenReturn("Title is required");

        ConstraintViolationException ex = new ConstraintViolationException(Set.of(violation));

        try (Response response = mapper.toResponse(ex)) {
            assertEquals(400, response.getStatus());
            assertEquals(MediaType.APPLICATION_JSON_TYPE, response.getMediaType());
            ApiErrorDto body = assertInstanceOf(ApiErrorDto.class, response.getEntity());
            assertEquals(400, body.status());
            assertEquals("Constraint Violation", body.error());
            assertEquals("Request validation failed", body.message());
            assertEquals(1, body.violations().size());
            assertEquals("createProblem.req.title", body.violations().get(0).field());
            assertEquals("Title is required", body.violations().get(0).message());
        }
    }
}
