package com.example.collabdoc.annotation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 文档角色权限校验注解(第 7 周)。
 *
 * <p>标注在 Controller 方法上,切面在方法执行前校验当前用户对目标文档的角色。
 * value 为允许的角色列表(owner / editor / viewer),空表示任意成员即可。
 *
 * <p>切面会从方法参数中查找名为 {@code docId} 的参数作为目标文档:数字按内部主键处理,
 * 非数字按业务键 {@code doc_document.doc_id}(如 doc-demo-001)查找。
 *
 * <pre>
 * &#64;RequireRole({"owner", "editor"})
 * &#64;PostMapping("/docs/{docId}/content")
 * public ApiResult<?> saveContent(@PathVariable String docId, ...)
 * </pre>
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RequireRole {

  /** 允许的角色;留空表示只要是文档成员即可 */
  String[] value() default {};

  /** 文档 ID 参数名,默认 docId */
  String docIdParam() default "docId";
}
