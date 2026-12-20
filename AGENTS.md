# Project instructions

## Code style

- Avoid imperative constructs whenever possible. Prefer declarative approaches such as `Array.prototype.reduce`, `map`, `flatMap`, and `filter`.
- Use `Array<T>` syntax, never `T[]`.
- When a prop name matches its variable name, prefer object spread shorthand such as `{...{ className }}` over explicit assignment like `className={className}`.
- Derive types and schemas from their source definitions instead of duplicating them, so the relationship between source and usage is maintained.

## Database work

- Always run migrations, schema checks, and query experiments against a scratch database.
- Clean up the scratch database when finished.
- Do not apply changes to the main development database unless explicitly asked to do so.

## Commits

- Always author commits as the agent, not as the repository owner.
- Include the specific model in the author name, for example `OpenCode (DeepSeek V4.1 Flash Free)`, and use `project_51226654_bot_7e64e906f65d4bff1c7086220ba4adfc@noreply.gitlab.com` as the email so GitLab attributes the commit to the OpenCode account.
- Do not use the identity from the local git config.
- Build a branch as a series of atomic commits. Each commit should focus on one thing and move the code closer to the branch's goal.
- Put preparatory changes first: make the change easy in one commit, then make the easy change in the next. For example, split type-only or refactor changes out of behavior changes and order them before the behavior change.
