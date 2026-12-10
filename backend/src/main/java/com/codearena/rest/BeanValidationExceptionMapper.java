package com.codearena.rest;

import com.codearena.dto.ApiErrorDto;
import jakarta.validation.ConstraintViolationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.util.List;

@Provider
public class BeanValidationExceptionMapper implements ExceptionMapper<ConstraintViolationException> {

    @Override
    public Response toResponse(ConstraintViolationException ex) {
        List<ApiErrorDto.FieldViolationDto> violations = ex.getConstraintViolations().stream()
                .map(v -> new ApiErrorDto.FieldViolationDto(
                        v.getPropertyPath() != null ? v.getPropertyPath().toString() : "",
                        v.getMessage()))
                .toList();
        ApiErrorDto body = new ApiErrorDto(
                Response.Status.BAD_REQUEST.getStatusCode(),
                "Constraint Violation",
                "Request validation failed",
                violations
        );
        return Response.status(Response.Status.BAD_REQUEST)
                .type(MediaType.APPLICATION_JSON)
                .entity(body)
                .build();
    }
}
