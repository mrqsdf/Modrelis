package fr.mrqsdf.modrelisbackend.dto.info;

import java.time.Instant;

public record ApiResponse<T>(
        String code,
        String description,
        T data,
        Instant timestamp
) implements Info {

    public static <T> ApiResponse<T> of(
            ApiInfo info,
            T data
    ) {
        return new ApiResponse<>(
                info.code(),
                info.description(),
                data,
                Instant.now()
        );
    }

    public static ApiResponse<Void> of(ApiInfo info) {
        return of(info, null);
    }
}