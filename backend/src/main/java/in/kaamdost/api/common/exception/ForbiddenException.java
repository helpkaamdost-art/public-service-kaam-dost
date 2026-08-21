package in.kaamdost.api.common.exception;

import org.springframework.http.HttpStatus;

/** Authenticated, but not allowed to touch this particular resource. */
public class ForbiddenException extends ApiException {

    public ForbiddenException(String message) {
        super(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
    }
}
