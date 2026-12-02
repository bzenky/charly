const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const AVATAR_HOST = "avatars.githubusercontent.com";
const AVATAR_SIZE = "460";
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Accepts `octocat`, `@octocat`, or a github.com profile URL; returns the login or null. */
export function parseGitHubUsername(input: string): string | null {
  const trimmed = input.trim();
  const profileMatch = trimmed.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)/i);
  const candidate = (profileMatch ? profileMatch[1] : trimmed).replace(/^@/, "");

  return GITHUB_LOGIN.test(candidate) ? candidate : null;
}

async function request(url: string, signal?: AbortSignal): Promise<Response> {
  try {
    return await fetch(url, { signal });
  } catch (error: unknown) {
    if (signal?.aborted) {
      throw error;
    }

    throw new Error("Could not reach GitHub. Check your connection and try again.");
  }
}

function parseAvatarUrl(value: unknown): URL | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === AVATAR_HOST ? url : null;
  } catch {
    return null;
  }
}

/**
 * Downloads a user's public GitHub avatar as a File.
 *
 * The REST API confirms the user exists (the avatar host serves a placeholder
 * for unknown names). When the API is unavailable, usually because of the
 * 60 requests/hour anonymous limit, it falls back to the avatar host directly.
 */
export async function fetchGitHubAvatar(username: string, signal?: AbortSignal): Promise<File> {
  let login = username;
  let avatarUrl = new URL(`https://${AVATAR_HOST}/${encodeURIComponent(username)}`);

  const userResponse = await request(
    `https://api.github.com/users/${encodeURIComponent(username)}`,
    signal,
  );

  if (userResponse.status === 404) {
    throw new Error(`No GitHub user named "${username}".`);
  }

  if (userResponse.ok) {
    const user = (await userResponse.json()) as { login?: unknown; avatar_url?: unknown };

    if (typeof user.login === "string" && GITHUB_LOGIN.test(user.login)) {
      login = user.login;
    }

    avatarUrl = parseAvatarUrl(user.avatar_url) ?? avatarUrl;
  }

  avatarUrl.searchParams.set("s", AVATAR_SIZE);

  const avatarResponse = await request(avatarUrl.href, signal);

  if (!avatarResponse.ok) {
    throw new Error(`GitHub could not serve the avatar for "${login}" (HTTP ${avatarResponse.status}).`);
  }

  const blob = await avatarResponse.blob();
  const extension = EXTENSIONS[blob.type.split(";")[0].trim()] ?? "png";

  return new File([blob], `${login}.${extension}`, { type: blob.type });
}
