package fr.mrqsdf.modrelisbackend.exception;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;

public class ApiException extends RuntimeException {

    private final ApiInfo info;

    public ApiException(ApiInfo info) {
        super(info.description());
        this.info = info;
    }

    public ApiInfo getInfo() {
        return info;
    }
}