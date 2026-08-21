package in.kaamdost.api.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Base for every deliberately thrown application error.
 *
 * <p>Carrying the status and a stable machine-readable code on the exception
 * keeps the exception handler free of {@code instanceof} chains, and gives API
 * clients something to branch on that will not break when copy is reworded.
 */
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
