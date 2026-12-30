// Run after export so this uses the exact version catalog deployed with the site.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const site = process.argv[2];
const { fetchVotes } = await import(pathToFileURL(resolve(site, '../lib/github.ts')));
const headers = { Authorization: 'Bearer ' + process.env.GH_TOKEN };
const repo = process.env.GITHUB_REPOSITORY;
const response = await fetch('https://api.github.com/repos/' + repo, { headers });
if (!response.ok || (await response.json()).private !== false) throw Error('Expected a public repository');
const reviews = await fetchVotes(repo, (url, options) =>
  fetch(url, { ...options, redirect: 'error', headers }),
);
writeFileSync(resolve(site, 'ratings.json'), JSON.stringify({ reviews, asOf: Date.now() }));
console.log('Published ratings:', reviews.length);
