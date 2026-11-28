package fr.mrqsdf.modrelisbackend.exception;

import fr.mrqsdf.modrelisbackend.dto.ValidationErrorDTO;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(ApiExceptionHandler.class);


    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiResponse<Void>> handleApiException(
            ApiException exception
    ) {
        ApiInfo info = exception.getInfo();

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleConflict(
            DataIntegrityViolationException exception
    ) {

        LOGGER.error("Conflit d'intégrité des données", exception);
        ApiInfo info = ApiInfo.DATA_CONFLICT;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleUnexpectedException(
            Exception exception
    ) {

        LOGGER.error("Erreur API inattendue", exception);


        ApiInfo info = ApiInfo.INTERNAL_ERROR;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }

    @ExceptionHandler({
            MethodArgumentTypeMismatchException.class,
            HttpMessageNotReadableException.class
    })
    public ResponseEntity<ApiResponse<Void>> handleInvalidRequest(
            Exception exception
    ) {
        ApiInfo info = ApiInfo.INVALID_REQUEST;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<List<ValidationErrorDTO>>>
    handleValidationException(
            MethodArgumentNotValidException exception
    ) {
        List<ValidationErrorDTO> errors = exception
                .getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error -> new ValidationErrorDTO(
                        error.getField(),
                        error.getDefaultMessage()
                ))
                .toList();

        ApiInfo info = ApiInfo.INVALID_REQUEST_DATA;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, errors));
    }

}