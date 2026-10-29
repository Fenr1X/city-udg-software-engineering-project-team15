package com.example.collabdoc.security;

import com.example.collabdoc.common.ErrorCode;
import lombok.Getter;

/**
 * JWT 解析异常,携带错误码(TOKEN_INVALID / TOKEN_EXPIRED)。
 */
@Getter
public class JwtTokenException extends RuntimeException {

  public enum Error {
    TOKEN_INVALID(ErrorCode.TOKEN_INVALID),
    TOKEN_EXPIRED(ErrorCode.TOKEN_EXPIRED);

    @Getter
    private final ErrorCode code;

    Error(ErrorCode code) {
      this.code = code;
    }
  }

  private final Error error;

  public JwtTokenException(Error error) {
    super(error.getCode().getMessage());
    this.error = error;
  }
}
