import { describe, expect, it } from "vitest";
import {
  createJavaFileContent,
  describeJavaFile,
  inferJavaTemplate,
  javaPackageForPath,
  javaTypeNameForPath,
} from "../../src/practice/java-file-template.js";

describe("Java file templates", () => {
  it("derives package and type names from a Gradle Java source path", () => {
    const path = "src/main/java/com/ducami/studymate/domain/study/entity/StudyEntity.java";

    expect(javaPackageForPath(path)).toBe(
      "com.ducami.studymate.domain.study.entity",
    );
    expect(javaTypeNameForPath(path)).toBe("StudyEntity");
    expect(inferJavaTemplate(path)).toBe("spring-entity");
  });

  it("creates a package declaration and matching Java class", () => {
    const source = createJavaFileContent(
      "src/main/java/com/ducami/studymate/domain/auth/AuthPolicy.java",
      "java-class",
    );

    expect(source).toContain("package com.ducami.studymate.domain.auth;");
    expect(source).toContain("public class AuthPolicy");
  });

  it("infers Spring stereotypes from file names", () => {
    expect(inferJavaTemplate("src/main/java/a/b/AuthController.java"))
      .toBe("spring-controller");
    expect(inferJavaTemplate("src/main/java/a/b/AuthService.java"))
      .toBe("spring-service");
    expect(inferJavaTemplate("src/main/java/a/b/UserRepository.java"))
      .toBe("spring-repository");
  });

  it("creates an entity with a predictable table and protected constructor", () => {
    const source = createJavaFileContent(
      "src/main/java/com/example/domain/StudyMemberEntity.java",
      "spring-entity",
    );

    expect(source).toContain('@Table(name = "tb_study_member")');
    expect(source).toContain("@NoArgsConstructor(access = AccessLevel.PROTECTED)");
    expect(source).toContain("private Long id;");
  });

  it("uses JUnit for test source files in automatic mode", () => {
    const path = "src/test/java/com/example/auth/AuthServiceTest.java";
    const source = createJavaFileContent(path, "auto");

    expect(inferJavaTemplate(path)).toBe("junit-test");
    expect(source).toContain("package com.example.auth;");
    expect(source).toContain("import org.junit.jupiter.api.Test;");
    expect(source).toContain("class AuthServiceTest");
  });

  it("describes the resolved automatic template for the dialog preview", () => {
    expect(
      describeJavaFile(
        "src/main/java/com/example/study/StudyRepository.java",
        "auto",
      ),
    ).toEqual({
      packageName: "com.example.study",
      typeName: "StudyRepository",
      template: "spring-repository",
      templateLabel: "Spring Data Repository",
    });
  });

  it("does not generate Java source for non-Java files", () => {
    expect(createJavaFileContent("src/main/resources/application.yaml", "auto"))
      .toBe("");
  });
});
