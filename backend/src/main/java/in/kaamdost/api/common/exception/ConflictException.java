package in.kaamdost.api.common.exception;

import org.springframework.http.HttpStatus;

/** The request is valid but conflicts with current state (duplicate, bad transition). */
public class ConflictException extends ApiException {

    public ConflictException(String message) {
        super(HttpStatus.CONFLICT, "CONFLICT", message);
    }

    public ConflictException(String code, String message) {
        super(HttpStatus.CONFLICT, code, message);
    }
}
