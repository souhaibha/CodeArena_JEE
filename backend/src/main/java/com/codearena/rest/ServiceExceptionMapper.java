package com.codearena.rest;

import com.codearena.dto.ApiErrorDto;
import com.codearena.service.ServiceException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

@Provider
public class ServiceExceptionMapper implements ExceptionMapper<ServiceException> {

    @Override
    public Response toResponse(ServiceException ex) {
        Response.Status status = ex.getStatus();
        ApiErrorDto body = ApiErrorDto.of(status.getStatusCode(), status.getReasonPhrase(), ex.getMessage());
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(body)
                .build();
    }
}
