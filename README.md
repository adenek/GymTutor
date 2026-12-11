# GymTutor

A local learning app for mathematics, physics, chemistry, biology and Czech literature, explained in French with Czech school vocabulary.

## Run on Windows

Download the source ZIP from [the latest release](https://github.com/adenek/GymTutor/releases/latest), extract it, open the `GymTutor` folder and double-click `run.bat`. The launcher installs a compatible Node.js runtime if necessary.

## Updates and progress

Use **Mettre à jour** in the app to download and install future versions. Updates preserve the local progress database, exercises, saved settings and API keys. The updater backs up the app and data before installation and restores them if the new version fails to start.

For the first upgrade of an older copy without this button, stop the app and replace its program files while keeping its existing `GymTutor/data` directory and `GymTutor/.env` file. Never replace those with another computer’s profile.

Personal data and API keys are excluded from this repository and its update packages.

## Development and publishing

From the `GymTutor` folder, run `npm start` for the app, `npm run dev` for development or `npm test` for validation. No npm dependencies need to be installed.

After changing `GymTutor/package.json` to a higher version, push the code to `main`. GitHub Actions tests the app and publishes a new release with the update files. Existing releases are kept unchanged.

See [the full documentation](GymTutor/README.md).
