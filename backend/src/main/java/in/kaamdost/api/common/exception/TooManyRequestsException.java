package in.kaamdost.api.common.exception;

import org.springframework.http.HttpStatus;

/** Rate limit or cooldown hit — used by OTP resend and, later, lead submission. */
public class TooManyRequestsException extends ApiException {

    public TooManyRequestsException(String message) {
        super(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", message);
    }
}
