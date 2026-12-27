# Contributing

1. Open an issue first for anything bigger than a small fix.
2. Fork the repo, or make a branch if you have access. Nobody pushes to `main`.
3. Check your change:

   ```sh
   claude plugin validate .
   ```

4. Open a pull request. Its title becomes the commit on `main`, so write it like `feat(scope): what a person can do now`.

A pull request is merged when the `secret-scan` check passes and every conversation is resolved. The scan reads every commit, so deleting a secret in a later commit does not help. If you committed a real key, cancel it at the service first.

Scripts in a skill run on other people's computers. Keep them short and readable, and say in `SKILL.md` what they download, send or delete.

Your commits show your email to everyone. To hide it, turn on "Keep my email addresses private" in your [GitHub email settings](https://github.com/settings/emails) and use the address shown there.
