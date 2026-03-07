import axios from 'axios';

export interface RepoDetails {
    owner: string;
    name: string;
    description: string;
    language: string;
    stargazers_count: number;
    size: number; // Size in KB
}

export interface Dependencies {
    [key: string]: string;
}

// Helper to parse GitHub URL and extract owner and repo
export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
    try {
        const urlObj = new URL(url);
        if (urlObj.hostname !== 'github.com') return null;

        const parts = urlObj.pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
            return { owner: parts[0], repo: parts[1] };
        }
    } catch {
        // maybe it's just owner/repo string
        const parts = url.split('/');
        if (parts.length === 2) {
            return { owner: parts[0], repo: parts[1] };
        }
    }
    return null;
}

// Fetch general repository info
export async function getRepoInfo(owner: string, repo: string): Promise<RepoDetails | null> {
    try {
        const response = await axios.get(`https://api.github.com/repos/${owner}/${repo}`);
        return {
            owner: response.data.owner.login,
            name: response.data.name,
            description: response.data.description,
            language: response.data.language,
            stargazers_count: response.data.stargazers_count,
            size: response.data.size,
        };
    } catch {
        console.error("Error fetching repo info");
        return null;
    }
}

// Fetch general repository tree info to estimate number of files
export async function getRepoTree(owner: string, repo: string, defaultBranch: string = 'main'): Promise<{ tree: any[] } | null> {
    try {
        // fetching recursive tree might be large, but it gives accurate file count.
        const response = await axios.get(`https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`);
        return {
            tree: response.data.tree
        };
    } catch {
        // Fallback to master if main fails
        if (defaultBranch === 'main') {
            return getRepoTree(owner, repo, 'master');
        }
        return null;
    }
}

// Fetch package manager files (package.json, composer.json, requirements.txt)
export async function getRepoDependencies(owner: string, repo: string): Promise<{ name: string; deps: Dependencies } | null> {
    const filesToCheck = ['package.json', 'composer.json', 'requirements.txt'];

    for (const filename of filesToCheck) {
        try {
            const url = `https://raw.githubusercontent.com/${owner}/${repo}/main/${filename}`;
            const response = await axios.get(url);

            if (filename === 'package.json') {
                const deps = {
                    ...(response.data.dependencies || {}),
                    ...(response.data.devDependencies || {})
                };
                return { name: filename, deps };
            }

            if (filename === 'composer.json') {
                const deps = {
                    ...(response.data.require || {}),
                    ...(response.data['require-dev'] || {})
                };
                return { name: filename, deps };
            }

            if (filename === 'requirements.txt') {
                // Simple parse for requirements.txt (format: packageName==version)
                const lines = (response.data as string).split('\n');
                const deps: Dependencies = {};
                lines.forEach(line => {
                    if (line && !line.startsWith('#')) {
                        const parts = line.split(/[=<>~]+/);
                        if (parts.length > 0) deps[parts[0].trim()] = line;
                    }
                });
                return { name: filename, deps };
            }
        } catch {
            // Let it continue and try the next branch (master instead of main)
            try {
                const urlMaster = `https://raw.githubusercontent.com/${owner}/${repo}/master/${filename}`;
                const responseMaster = await axios.get(urlMaster);

                if (filename === 'package.json') {
                    const deps = {
                        ...(responseMaster.data.dependencies || {}),
                        ...(responseMaster.data.devDependencies || {})
                    };
                    return { name: filename, deps };
                }

                if (filename === 'composer.json') {
                    const deps = {
                        ...(responseMaster.data.require || {}),
                        ...(responseMaster.data['require-dev'] || {})
                    };
                    return { name: filename, deps };
                }

                if (filename === 'requirements.txt') {
                    const lines = (responseMaster.data as string).split('\n');
                    const deps: Dependencies = {};
                    lines.forEach(line => {
                        if (line && !line.startsWith('#')) {
                            const parts = line.split(/[=<>~]+/);
                            if (parts.length > 0) deps[parts[0].trim()] = line;
                        }
                    });
                    return { name: filename, deps };
                }
            } catch {
                // Not found on master either, continue loop
            }
        }
    }

    return null;
}
