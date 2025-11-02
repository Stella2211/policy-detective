import { describe, it, expect, beforeEach } from "vitest"
import { SELF } from "cloudflare:test"

// Response type definitions
interface ServiceInfoResponse {
  message: string
}

interface UploadSuccessResponse {
  key: string
}

interface ErrorResponse {
  message: string
}

// Type guard functions
function isServiceInfoResponse(data: unknown): data is ServiceInfoResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof (data as ServiceInfoResponse).message === "string"
  )
}

function isUploadSuccessResponse(data: unknown): data is UploadSuccessResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "key" in data &&
    typeof (data as UploadSuccessResponse).key === "string"
  )
}

function isErrorResponse(data: unknown): data is ErrorResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof (data as ErrorResponse).message === "string"
  )
}

describe("Images Service", () => {
  describe("GET /", () => {
    it("should return service information", async () => {
      const response = await SELF.fetch("http://localhost/")
      expect(response.status).toBe(200)

      const data = await response.json()
      expect(isServiceInfoResponse(data)).toBe(true)
      if (isServiceInfoResponse(data)) {
        expect(data).toHaveProperty("message")
        expect(typeof data.message).toBe("string")
        expect(data.message).toBe("Policy Detective Images Service")
      }
    })
  })

  describe("POST /upload", () => {
    it("should upload an image file", async () => {
      // Create a test image file
      const imageBlob = new Blob(["fake image content"], {
        type: "image/jpeg",
      })
      const formData = new FormData()
      formData.append(
        "file",
        new File([imageBlob], "test.jpg", { type: "image/jpeg" }),
      )

      const response = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      expect(response.status).toBe(201)

      const data = await response.json()
      expect(isUploadSuccessResponse(data)).toBe(true)
      if (isUploadSuccessResponse(data)) {
        expect(data).toHaveProperty("key")
        expect(typeof data.key).toBe("string")
        expect(data.key).toBeDefined()
        expect(data.key).toMatch(/^cards\/[\w-]+\.jpg$/)
      }
    })

    it("should accept PNG files", async () => {
      const imageBlob = new Blob(["fake png content"], {
        type: "image/png",
      })
      const formData = new FormData()
      formData.append(
        "file",
        new File([imageBlob], "test.png", { type: "image/png" }),
      )

      const response = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      expect(response.status).toBe(201)

      const data = await response.json()
      expect(isUploadSuccessResponse(data)).toBe(true)
      if (isUploadSuccessResponse(data)) {
        expect(data).toHaveProperty("key")
        expect(typeof data.key).toBe("string")
        expect(data.key).toMatch(/^cards\/[\w-]+\.png$/)
      }
    })

    it("should accept WebP files", async () => {
      const imageBlob = new Blob(["fake webp content"], {
        type: "image/webp",
      })
      const formData = new FormData()
      formData.append(
        "file",
        new File([imageBlob], "test.webp", { type: "image/webp" }),
      )

      const response = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      expect(response.status).toBe(201)

      const data = await response.json()
      expect(isUploadSuccessResponse(data)).toBe(true)
      if (isUploadSuccessResponse(data)) {
        expect(data).toHaveProperty("key")
        expect(typeof data.key).toBe("string")
        expect(data.key).toMatch(/^cards\/[\w-]+\.webp$/)
      }
    })

    it("should reject files without file field", async () => {
      const formData = new FormData()

      const response = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(isErrorResponse(data)).toBe(true)
      if (isErrorResponse(data)) {
        expect(data).toHaveProperty("message")
        expect(typeof data.message).toBe("string")
        expect(data.message).toBe("ファイルが見つかりません")
      }
    })

    it("should reject unsupported file types", async () => {
      const textBlob = new Blob(["not an image"], { type: "text/plain" })
      const formData = new FormData()
      formData.append(
        "file",
        new File([textBlob], "test.txt", { type: "text/plain" }),
      )

      const response = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(isErrorResponse(data)).toBe(true)
      if (isErrorResponse(data)) {
        expect(data).toHaveProperty("message")
        expect(typeof data.message).toBe("string")
        expect(data.message).toBe("サポートされていないファイル形式です")
      }
    })

    it("should reject files larger than 5MB", async () => {
      // Create a 6MB blob
      const largeBlob = new Blob([new ArrayBuffer(6 * 1024 * 1024)], {
        type: "image/jpeg",
      })
      const formData = new FormData()
      formData.append(
        "file",
        new File([largeBlob], "large.jpg", { type: "image/jpeg" }),
      )

      const response = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(isErrorResponse(data)).toBe(true)
      if (isErrorResponse(data)) {
        expect(data).toHaveProperty("message")
        expect(typeof data.message).toBe("string")
        expect(data.message).toBe("ファイルサイズが大きすぎます（最大5MB）")
      }
    })
  })

  describe("GET /:key", () => {
    it("should return 404 for non-existent image", async () => {
      const response = await SELF.fetch(
        "http://localhost/cards/non-existent.jpg",
      )
      expect(response.status).toBe(404)

      const data = await response.json()
      expect(isErrorResponse(data)).toBe(true)
      if (isErrorResponse(data)) {
        expect(data).toHaveProperty("message")
        expect(typeof data.message).toBe("string")
        expect(data.message).toBe("画像が見つかりません")
      }
    })

    it("should retrieve uploaded image", async () => {
      // First upload an image
      const imageBlob = new Blob(["test image content"], {
        type: "image/jpeg",
      })
      const formData = new FormData()
      formData.append(
        "file",
        new File([imageBlob], "test.jpg", { type: "image/jpeg" }),
      )

      const uploadResponse = await SELF.fetch("http://localhost/upload", {
        method: "POST",
        body: formData,
      })

      const uploadData = await uploadResponse.json()
      expect(isUploadSuccessResponse(uploadData)).toBe(true)
      if (!isUploadSuccessResponse(uploadData)) {
        throw new Error("Upload failed: response does not have key property")
      }

      expect(uploadData).toHaveProperty("key")
      expect(typeof uploadData.key).toBe("string")
      const imageKey = uploadData.key

      // Then retrieve it
      const getResponse = await SELF.fetch(`http://localhost/${imageKey}`)

      expect(getResponse.status).toBe(200)
      expect(getResponse.headers.get("content-type")).toBe("image/jpeg")
      expect(getResponse.headers.get("cache-control")).toContain(
        "max-age=31536000",
      )
    })
  })
})
