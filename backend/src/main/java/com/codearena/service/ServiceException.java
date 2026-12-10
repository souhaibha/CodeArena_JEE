package com.codearena.service;

import jakarta.ws.rs.core.Response;

public class ServiceException extends RuntimeException {

    private final Response.Status status;

    public ServiceException(Response.Status status, String message) {
        super(message);
        this.status = status;
    }

    public Response.Status getStatus() {
        return status;
    }

    public static ServiceException badRequest(String message) {
        return new ServiceException(Response.Status.BAD_REQUEST, message);
    }

    public static ServiceException unauthorized(String message) {
        return new ServiceException(Response.Status.UNAUTHORIZED, message);
    }

    public static ServiceException forbidden(String message) {
        return new ServiceException(Response.Status.FORBIDDEN, message);
    }

    public static ServiceException notFound(String message) {
        return new ServiceException(Response.Status.NOT_FOUND, message);
    }

    public static ServiceException conflict(String message) {
        return new ServiceException(Response.Status.CONFLICT, message);
    }
}
