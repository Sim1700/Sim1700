import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(await (await import("node:fs/promises")).readFile(resolve(root, "profile/config.json"), "utf8"));
const username = config.username;
const token = process.env.GITHUB_TOKEN;

async function github(path) {
  const response = await fetch(`https://api.github.com/${path}`, {
    headers: {
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} for /${path}: ${body.slice(0, 300)}`);
  }
  return response.json();
}

const [user, repos, events] = await Promise.all([
  github(`users/${username}`),
  github(`users/${username}/repos?per_page=100&sort=updated`),
  github(`users/${username}/events?per_page=100`)
]);


async function githubGraphQL(query, variables = {}) {
  if (!token) throw new Error("GITHUB_TOKEN is required for contribution data.");
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { "Accept": "application/vnd.github+json", "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables })
  });
  const result = await response.json();
  if (!response.ok || result.errors?.length) throw new Error(result.errors?.map(error => error.message).join("; ") || `GraphQL HTTP ${response.status}`);
  return result.data;
}
const contributionEnd = new Date();
const contributionStart = new Date(contributionEnd);
contributionStart.setUTCDate(contributionStart.getUTCDate() - 364);
let contributionCalendar = null;
try {
  const contributionData = await githubGraphQL(`
    query ProfileContributions($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionCount color weekday } }
          }
        }
      }
    }
  `, { login: username, from: contributionStart.toISOString(), to: contributionEnd.toISOString() });
  const collection = contributionData.user?.contributionsCollection;
  contributionCalendar = collection?.contributionCalendar ? { ...collection.contributionCalendar, totalCommitContributions: collection.totalCommitContributions, totalIssueContributions: collection.totalIssueContributions, totalPullRequestContributions: collection.totalPullRequestContributions, totalPullRequestReviewContributions: collection.totalPullRequestReviewContributions } : null;
  console.log(`Fetched contribution calendar: ${contributionCalendar?.totalContributions ?? 0} contributions in the last year.`);
} catch (error) {
  console.warn(`Contribution calendar unavailable: ${error.message}`);
}

const ownedRepos = repos.filter(repo => !repo.fork && !repo.archived);
const commitLists = await Promise.all(ownedRepos.map(async repo => {
  try {
    const commits = await github(`repos/${username}/${repo.name}/commits?author=${username}&per_page=100`);
    return commits.map(commit => ({
      type: "PushEvent",
      repo: repo.full_name,
      created_at: commit.commit?.author?.date ?? commit.commit?.committer?.date ?? null,
      public: true
    })).filter(commit => commit.created_at);
  } catch (error) {
    console.warn(`Skipping commits for ${repo.name}: ${error.message}`);
    return [];
  }
}));
const commitActivity = commitLists.flat();
const languageTotals = new Map();
for (const repo of ownedRepos) {
  if (!repo.languages_url) continue;
  try {
    const languages = await github(repo.languages_url.replace("https://api.github.com/", ""));
    for (const [language, bytes] of Object.entries(languages)) {
      languageTotals.set(language, (languageTotals.get(language) ?? 0) + bytes);
    }
  } catch (error) {
    console.warn(`Skipping languages for ${repo.name}: ${error.message}`);
  }
}

const languages = [...languageTotals.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 6)
  .map(([name, bytes]) => ({ name, bytes }));

const data = {
  fetchedAt: new Date().toISOString(),
  user: {
    login: user.login,
    name: user.name ?? config.displayName,
    bio: user.bio ?? config.tagline,
    location: config.location ?? user.location ?? null,
    avatarUrl: user.avatar_url,
    htmlUrl: user.html_url,
    publicRepos: user.public_repos ?? ownedRepos.length,
    followers: user.followers ?? 0,
    following: user.following ?? 0,
    createdAt: user.created_at
  },
  totals: {
    repositories: ownedRepos.length,
    stars: ownedRepos.reduce((sum, repo) => sum + repo.stargazers_count, 0),
    forks: ownedRepos.reduce((sum, repo) => sum + repo.forks_count, 0)
  },
  languages,
  contributions: contributionCalendar,
  activity: [...events.map(event => ({
    type: event.type,
    repo: event.repo?.name ?? null,
    createdAt: event.created_at,
    public: event.public
  })), ...commitActivity.map(event => ({
    type: event.type,
    repo: event.repo,
    createdAt: event.created_at,
    public: true
  }))].filter((event, index, all) =>
    all.findIndex(item => item.repo === event.repo && item.createdAt === event.createdAt) === index
  ),
  repositories: ownedRepos
    .sort((a, b) => new Date(b.pushed_at ?? b.updated_at) - new Date(a.pushed_at ?? a.updated_at))
    .slice(0, 8)
    .map(repo => ({
      name: repo.name,
      description: repo.description,
      url: repo.html_url,
      language: repo.language,
      stars: repo.stargazers_count,
      updatedAt: repo.pushed_at ?? repo.updated_at
    }))
};

const output = resolve(root, "profile/data/github.json");
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(data, null, 2) + "\n");
console.log(`Fetched @${username}: ${data.totals.repositories} repositories, ${data.totals.stars} stars.`);
