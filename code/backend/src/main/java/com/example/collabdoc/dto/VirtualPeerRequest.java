package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 协同服务请求 AI 虚拟协作者生成正文的内部入参。
 */
public record VirtualPeerRequest(
    @NotBlank String docId,
    @Size(max = 20000) String text,
    @NotBlank @Size(max = 2000) String instruction
) {}
