import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { CreateRoomDialog } from "./CreateRoomDialog"

// Mock the router
const mockNavigate = vi.fn()
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

// Mock the client
const mockPost = vi.fn()
vi.mock("../lib/client", () => ({
  client: {
    rooms: {
      $post: mockPost,
    },
  },
}))

describe("CreateRoomDialog", () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    vi.clearAllMocks()
  })

  const renderComponent = (props = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <CreateRoomDialog
          open={true}
          onOpenChange={vi.fn()}
          {...props}
        />
      </QueryClientProvider>,
    )
  }

  it("should render dialog with form fields", () => {
    renderComponent()

    expect(screen.getByText("新しいルームを作成")).toBeInTheDocument()
    expect(screen.getByLabelText("ルーム名")).toBeInTheDocument()
    expect(screen.getByLabelText("最大プレイヤー数（探偵役）")).toBeInTheDocument()
    expect(screen.getByLabelText("公開ルーム")).toBeInTheDocument()
  })

  it("should show password field when public is turned off", async () => {
    renderComponent()

    const publicSwitch = screen.getByLabelText("公開ルーム")
    fireEvent.click(publicSwitch)

    await waitFor(() => {
      expect(screen.getByLabelText("パスワード")).toBeInTheDocument()
    })
  })

  it("should submit form with valid data", async () => {
    const mockResponse = {
      ok: true,
      json: async () => ({
        id: "room-123",
        name: "Test Room",
        isPublic: true,
        maxPlayers: 3,
      }),
    }
    mockPost.mockResolvedValue(mockResponse)

    const onSuccess = vi.fn()
    renderComponent({ onSuccess })

    const nameInput = screen.getByLabelText("ルーム名")
    fireEvent.change(nameInput, { target: { value: "Test Room" } })

    const submitButton = screen.getByText("作成する")
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith({
        json: {
          name: "Test Room",
          isPublic: true,
          maxPlayers: 3,
        },
      })
    })

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled()
      expect(mockNavigate).toHaveBeenCalledWith({
        to: "/rooms/$id",
        params: { id: "room-123" },
      })
    })
  })

  it("should submit with password for private room", async () => {
    const mockResponse = {
      ok: true,
      json: async () => ({
        id: "room-456",
        name: "Private Room",
        isPublic: false,
        password: "secret123",
        maxPlayers: 2,
      }),
    }
    mockPost.mockResolvedValue(mockResponse)

    renderComponent()

    const nameInput = screen.getByLabelText("ルーム名")
    fireEvent.change(nameInput, { target: { value: "Private Room" } })

    const maxPlayersInput = screen.getByLabelText("最大プレイヤー数（探偵役）")
    fireEvent.change(maxPlayersInput, { target: { value: "2" } })

    const publicSwitch = screen.getByLabelText("公開ルーム")
    fireEvent.click(publicSwitch)

    await waitFor(() => {
      const passwordInput = screen.getByLabelText("パスワード")
      fireEvent.change(passwordInput, { target: { value: "secret123" } })
    })

    const submitButton = screen.getByText("作成する")
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith({
        json: {
          name: "Private Room",
          isPublic: false,
          password: "secret123",
          maxPlayers: 2,
        },
      })
    })
  })

  it("should display error message on failure", async () => {
    const mockResponse = {
      ok: false,
      text: async () => "Failed to create room",
    }
    mockPost.mockResolvedValue(mockResponse)

    renderComponent()

    const nameInput = screen.getByLabelText("ルーム名")
    fireEvent.change(nameInput, { target: { value: "Test Room" } })

    const submitButton = screen.getByText("作成する")
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText("Failed to create room")).toBeInTheDocument()
    })
  })

  it("should disable submit button while loading", async () => {
    mockPost.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000)),
    )

    renderComponent()

    const nameInput = screen.getByLabelText("ルーム名")
    fireEvent.change(nameInput, { target: { value: "Test Room" } })

    const submitButton = screen.getByText("作成する")
    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText("作成中...")).toBeInTheDocument()
      expect(submitButton).toBeDisabled()
    })
  })

  it("should call onOpenChange when cancel is clicked", () => {
    const onOpenChange = vi.fn()
    renderComponent({ onOpenChange })

    const cancelButton = screen.getByText("キャンセル")
    fireEvent.click(cancelButton)

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
