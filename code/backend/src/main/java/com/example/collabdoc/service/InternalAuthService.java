package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * 服务间内部鉴权(US-403):校验协同服务调用后端接口时携带的 {@code X-Collab-Internal-Key}。
 *
 * <p>为什么不能只靠用户令牌:用户令牌只证明"这个人是谁",不证明"调用方是协同服务"。
 * 内部接口如果只校验用户令牌,任何拿到令牌的客户端都能直接调,等于把服务端口暴露给前端。
 *
 * <p>比较用 {@link MessageDigest#isEqual} 做常量时间比较,避免按字节短路带来的时序侧信道。
 */
@Service
public class InternalAuthService {

  /** 内部密钥请求头,与 collab-server 的 COLLAB_INTERNAL_KEY 对齐 */
  public static final String INTERNAL_KEY_HEADER = "X-Collab-Internal-Key";

  private final byte[] expectedKey;

  public InternalAuthService(@Value("${collab.internal-key:}") String internalKey) {
    this.expectedKey = internalKey == null
        ? new byte[0]
        : internalKey.getBytes(StandardCharsets.UTF_8);
  }

  /**
   * 校验请求头中的内部密钥,不通过直接抛 403。
   *
   * @param providedKey 请求头 X-Collab-Internal-Key 的值,可为 null
   */
  public void verify(String providedKey) {
    if (expectedKey.length == 0) {
      // 未配置密钥时拒绝所有内部调用,而不是放行(fail-closed)
      throw new BusinessException(ErrorCode.FORBIDDEN, "服务间鉴权未配置");
    }
    if (providedKey == null || providedKey.isBlank()) {
      throw new BusinessException(ErrorCode.FORBIDDEN, "缺少内部调用密钥");
    }
    byte[] provided = providedKey.getBytes(StandardCharsets.UTF_8);
    if (!MessageDigest.isEqual(provided, expectedKey)) {
      throw new BusinessException(ErrorCode.FORBIDDEN, "内部调用密钥不正确");
    }
  }
}
