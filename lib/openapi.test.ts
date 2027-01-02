import { describe, expect, it } from "vitest";
import { openApiDocument } from "./openapi";

describe("openApiDocument", () => {
  it("documents the public docs surface and key LMS API groups", () => {
    expect(openApiDocument.openapi).toBe("3.0.3");
    expect(openApiDocument.paths["/api/courses"]).toBeDefined();
    expect(openApiDocument.paths["/api/courses/{courseId}/modules"]).toBeDefined();
    expect(openApiDocument.paths["/api/courses/{courseId}/modules/{moduleId}/lessons"]).toBeDefined();
    expect(openApiDocument.paths["/api/user/profile"]).toBeDefined();
    expect(openApiDocument.paths["/api/admin/users/{userId}"]).toBeDefined();
    expect(openApiDocument.paths["/api/stripe/checkout"]).toBeDefined();
  });

  it("marks protected mutation endpoints with session-cookie security", () => {
    const coursesPath = openApiDocument.paths["/api/courses"] as {
      post: { security?: unknown };
    };
    const profilePath = openApiDocument.paths["/api/user/profile"] as {
      patch: { security?: unknown };
    };
    const adminPath = openApiDocument.paths["/api/admin/users/{userId}"] as {
      delete: { security?: unknown };
    };

    expect(coursesPath.post.security).toEqual([{ sessionCookie: [] }]);
    expect(profilePath.patch.security).toEqual([{ sessionCookie: [] }]);
    expect(adminPath.delete.security).toEqual([{ sessionCookie: [] }]);
  });

  it("keeps the session cookie scheme available to Swagger UI", () => {
    expect(openApiDocument.components.securitySchemes.sessionCookie).toEqual(
      expect.objectContaining({
        type: "apiKey",
        in: "cookie",
      })
    );
  });

  it("documents module rename/delete and authenticated multipart thumbnail uploads", () => {
    const modulePath = openApiDocument.paths["/api/courses/{courseId}/modules/{moduleId}"] as {
      patch: { security: unknown }; delete: { security: unknown };
    };
    const thumbnailPath = openApiDocument.paths["/api/courses/{courseId}/thumbnail"] as {
      post: { security: unknown; requestBody: { content: Record<string, unknown> }; responses: Record<string, unknown> };
    };
    expect(modulePath.patch.security).toEqual([{ sessionCookie: [] }]);
    expect(modulePath.delete.security).toEqual([{ sessionCookie: [] }]);
    expect(thumbnailPath.post.security).toEqual([{ sessionCookie: [] }]);
    expect(thumbnailPath.post.requestBody.content["multipart/form-data"]).toBeDefined();
    expect(thumbnailPath.post.responses["413"]).toBeDefined();
    expect(thumbnailPath.post.responses["503"]).toBeDefined();
  });

  it("publishes the application signup contract with an eight-character password minimum", () => {
    expect(openApiDocument.paths["/api/auth/sign-up"]).toBeDefined();
    const signup = openApiDocument.components.schemas.SignUpInput as {
      properties: { password: { minLength: number; maxLength: number } };
    };
    expect(signup.properties.password).toMatchObject({ minLength: 8, maxLength: 128 });
  });
});
