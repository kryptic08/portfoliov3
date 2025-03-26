import { AUTH_CREDENTIALS } from "./constants";

interface AuthResult {
  success: boolean;
  error?: string;
}

export async function checkAuth(request: Request): Promise<AuthResult> {
  // Get authorization header
  const authHeader = request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return {
      success: false,
      error: "Missing authentication"
    };
  }

  // Parse credentials from Basic Auth header
  try {
    const base64Credentials = authHeader.split(" ")[1];
    const credentials = atob(base64Credentials);
    const [username, password] = credentials.split(":");

    // Compare with expected credentials
    if (
      username === AUTH_CREDENTIALS.username &&
      password === AUTH_CREDENTIALS.password
    ) {
      return { success: true };
    } else {
      return {
        success: false,
        error: "Invalid credentials"
      };
    }
  } catch (error) {
    return {
      success: false,
      error: "Invalid authorization header format"
    };
  }
}
