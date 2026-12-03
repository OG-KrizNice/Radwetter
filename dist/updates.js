{
  const versionLabel = $('#appVersion');
  const button = $('#checkUpdate');
  const status = $('#updateStatus');
  const download = $('#updateDownload');
  const releases = 'https://api.github.com/repos/OG-KrizNice/Radwetter/releases/latest';
  const parseVersion = value => {
    const match = typeof value === 'string' && /^v?(\d+)\.(\d+)\.(\d+)$/.exec(value);
    return match ? match.slice(1).map(Number) : null;
  };
  let localVersion;

  if (location.hostname === 'appassets.androidplatform.net') download.removeAttribute('target');

  json('version.json').then(({version}) => {
    localVersion = parseVersion(version);
    if (!localVersion) throw Error('Ungültige Versionsnummer');
    versionLabel.textContent = version;
    button.disabled = false;
  }).catch(() => {
    status.textContent = 'App-Version konnte nicht geladen werden.';
  });

  button.onclick = async () => {
    button.disabled = true;
    download.hidden = true;
    status.textContent = 'GitHub wird geprüft …';
    try {
      const response = await fetch(releases, {
        cache: 'no-store', signal: AbortSignal.timeout(9000)
      });
      if (response.status === 404) {
        status.textContent = 'Auf GitHub ist noch keine Version veröffentlicht.';
        return;
      }
      if (!response.ok) throw Error('GitHub nicht erreichbar');
      const {tag_name: tag} = await response.json();
      const latestVersion = parseVersion(tag);
      if (!latestVersion) throw Error('Unbekanntes Versionsformat');
      const difference = latestVersion.map((part, index) => part - localVersion[index]).find(part => part !== 0) || 0;
      download.hidden = difference <= 0;
      if (difference > 0) status.textContent = 'Version ' + tag.replace(/^v/, '') + ' ist verfügbar.';
      else if (difference < 0) status.textContent = 'Diese Version ist neuer als der veröffentlichte Stand.';
      else status.textContent = 'Radwetter ist auf dem neuesten Stand.';
    } catch {
      status.textContent = 'Update-Prüfung derzeit nicht möglich. Bitte später erneut versuchen.';
    } finally {
      button.disabled = false;
    }
  };
}
