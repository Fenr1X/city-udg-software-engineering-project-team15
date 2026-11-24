package com.example.collabdoc.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.User;
import com.example.collabdoc.dto.RegisterRequest;
import com.example.collabdoc.dto.UserUpdateRequest;
import com.example.collabdoc.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * 用户服务:注册、登录校验、资料维护。
 */
@Service
@RequiredArgsConstructor
public class UserService {

  private final UserMapper userMapper;
  private final PasswordEncoder passwordEncoder;

  /** 注册:用户名唯一校验 + BCrypt 加密 */
  public User register(RegisterRequest req) {
    Long count = userMapper.selectCount(
        new LambdaQueryWrapper<User>().eq(User::getUsername, req.getUsername()));
    if (count != null && count > 0) {
      throw new BusinessException(ErrorCode.USERNAME_EXISTS);
    }
    User user = new User();
    user.setUsername(req.getUsername());
    user.setPassword(passwordEncoder.encode(req.getPassword()));
    user.setEmail(req.getEmail());
    user.setNickname(req.getUsername());
    userMapper.insert(user);
    return user;
  }

  /** 登录:校验用户名密码 */
  public User login(String username, String password) {
    User user = userMapper.selectOne(
        new LambdaQueryWrapper<User>().eq(User::getUsername, username));
    if (user == null || !passwordEncoder.matches(password, user.getPassword())) {
      throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
    }
    return user;
  }

  public User getById(Long id) {
    User user = userMapper.selectById(id);
    if (user == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "用户不存在");
    }
    return user;
  }

  /** 更新当前用户资料:仅更新请求中非 null 的字段 */
  public User updateProfile(Long userId, UserUpdateRequest req) {
    getById(userId);

    // 使用 UpdateWrapper 显式 set,允许把 email / avatar 清空为 null
    LambdaUpdateWrapper<User> update = new LambdaUpdateWrapper<User>()
        .eq(User::getId, userId);
    boolean changed = false;

    if (req.getNickname() != null) {
      if (req.getNickname().isBlank()) {
        throw new BusinessException(ErrorCode.BAD_REQUEST, "昵称不能为空");
      }
      update.set(User::getNickname, req.getNickname().trim());
      changed = true;
    }
    if (req.getEmail() != null) {
      update.set(User::getEmail, blankToNull(req.getEmail()));
      changed = true;
    }
    if (req.getAvatar() != null) {
      update.set(User::getAvatar, blankToNull(req.getAvatar()));
      changed = true;
    }

    if (changed) {
      userMapper.update(null, update);
    }
    return getById(userId);
  }

  private String blankToNull(String value) {
    String trimmed = value.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }
}
