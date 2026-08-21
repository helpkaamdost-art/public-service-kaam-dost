package in.kaamdost.api.common;

import in.kaamdost.api.common.exception.ApiException;
import jakarta.validation.ConstraintViolationException;
import java.net.URI;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Turns every exception into an RFC 7807 {@code application/problem+json} body.
 *
 * <p>Two rules drive this class:
 *
 * <ol>
 *   <li><b>Never leak internals.</b> Unexpected exceptions are logged with a
 *       stack trace server-side and returned as a generic message with a
 *       correlation id. A stack trace in an HTTP response is a gift to an
 *       attacker and useless to a legitimate client.</li>
 *   <li><b>Never leak existence.</b> Constraint violations are translated to a
 *       neutral conflict message rather than echoing the database's
 *       "duplicate key value violates unique constraint uq_users_email",
 *       which would confirm whether an address is registered.</li>
 * </ol>
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private static final URI PROBLEM_BASE = URI.create("https://kaamdost.in/problems/");

    @ExceptionHandler(ApiException.class)
    public ProblemDetail handleApiException(ApiException ex) {
        log.debug("Handled API exception [{}]: {}", ex.getCode(), ex.getMessage());
        return problem(ex.getStatus(), ex.getCode(), ex.getMessage());
    }

    /** Bean-validation failures on {@code @Valid @RequestBody} arguments. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleBodyValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                fieldErrors.putIfAbsent(error.getField(), error.getDefaultMessage()));

        ProblemDetail detail = problem(
                HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "One or more fields are invalid");
        detail.setProperty("fieldErrors", fieldErrors);
        return detail;
    }

    /** Validation on path variables and request params. */
    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleParamValidation(ConstraintViolationException ex) {
        return problem(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", ex.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleIntegrityViolation(DataIntegrityViolationException ex) {
        // Logged in full, reported vaguely — see rule 2 in the class javadoc.
        log.warn("Data integrity violation", ex);
        return problem(HttpStatus.CONFLICT, "CONSTRAINT_VIOLATION",
                "That change conflicts with data already stored. Check for duplicates.");
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ProblemDetail handleOptimisticLock(OptimisticLockingFailureException ex) {
        return problem(HttpStatus.CONFLICT, "STALE_RECORD",
                "This record was changed by someone else. Reload and try again.");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ProblemDetail handleAccessDenied(AccessDeniedException ex) {
        return problem(HttpStatus.FORBIDDEN, "FORBIDDEN",
                "You do not have permission to perform this action");
    }

    @ExceptionHandler(AuthenticationException.class)
    public ProblemDetail handleAuthentication(AuthenticationException ex) {
        return problem(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED",
                "Authentication is required");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception ex) {
        String reference = Long.toHexString(System.nanoTime());
        log.error("Unhandled exception [ref={}]", reference, ex);

        ProblemDetail detail = problem(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "Something went wrong on our side. Quote reference " + reference + " if you report this.");
        detail.setProperty("reference", reference);
        return detail;
    }

    private ProblemDetail problem(HttpStatus status, String code, String message) {
        ProblemDetail detail = ProblemDetail.forStatusAndDetail(status, message);
        detail.setType(PROBLEM_BASE.resolve(code.toLowerCase().replace('_', '-')));
        detail.setTitle(status.getReasonPhrase());
        detail.setProperty("code", code);
        detail.setProperty("timestamp", Instant.now().toString());
        return detail;
    }
}
