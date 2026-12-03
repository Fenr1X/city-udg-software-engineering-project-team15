package com.example.collabdoc.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * OpenAPI / Swagger 配置(Sprint 4 / US-501)。
 *
 * <p>访问 http://localhost:8080/swagger-ui.html 查看交互式文档,
 * OpenAPI JSON 在 http://localhost:8080/v3/api-docs。
 *
 * <p>全局声明 Bearer JWT,在 Swagger UI 点 Authorize 填入登录接口返回的 token 后,
 * 后续接口会自动带上 Authorization 头,省去手工贴 token。
 */
@Configuration
public class OpenApiConfig {

  private static final String SECURITY_SCHEME = "bearerAuth";

  @Bean
  public OpenAPI collabDocOpenAPI() {
    return new OpenAPI()
        .info(new Info()
            .title("DevCollab 业务后端 API")
            .version("0.1.0")
            .description("""
                文档协同平台的业务后端接口:认证与用户、文档与成员、AI 网关、待办提取、权限事件。

                约定:
                - 所有接口统一返回 `{code, message, data, path, timestamp}`,`code=0` 表示成功;
                - 除 `/api/auth/**`、`/api/internal/**`、`/api/events/**` 外,均需 `Authorization: Bearer <token>`;
                - 路径参数 `{docId}` 是业务键(`doc_document.doc_id`,形如 `doc-xxxx`),不是自增主键。"""))
        .components(new Components().addSecuritySchemes(SECURITY_SCHEME,
            new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")
                .description("登录接口返回的 accessToken,直接粘贴,不用加 Bearer 前缀")))
        .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME));
  }
}
