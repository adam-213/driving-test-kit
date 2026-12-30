# Vlastná kópia na vašom účte GitHub

Stránku s testami si môžete skopírovať na svoj účet GitHub. Je to zadarmo a budete mať vlastnú adresu. Stačia na to tri kroky v prehliadači, nič netreba inštalovať.

## V prehliadači (odporúčané)

1. Prihláste sa na [github.com](https://github.com). Ak účet nemáte, [vytvorte si ho](https://github.com/signup).
2. Otvorte [stránku na vytvorenie kópie](https://github.com/adam-213/driving-test-kit/fork) a kliknite na **Create fork**.
3. Vo svojej kópii otvorte **Settings → Pages**. Pri **Source** nechajte **Deploy from a branch**, pri **Branch** vyberte **main** a **/ (root)** a kliknite na **Save**.

O pár minút bude stránka na adrese `https://VASE-MENO.github.io/driving-test-kit/`, kde `VASE-MENO` je vaše používateľské meno na GitHube.

## Pomocou skriptu

Skript urobí kroky 2 a 3 za vás. Potrebuje program [GitHub CLI](https://cli.github.com); ak v ňom nie ste prihlásení, skript vás prihlási cez prehliadač.

- **Windows:** stiahnite si [vytvor-kopiu.ps1](vytvor-kopiu.ps1), kliknite naň pravým tlačidlom a vyberte **Run with PowerShell** (Spustiť pomocou PowerShellu).
- **Mac a Linux:** stiahnite si [vytvor-kopiu.sh](vytvor-kopiu.sh) a v termináli spustite `bash vytvor-kopiu.sh`.

## Aktualizácie

Kópia sa sama neaktualizuje. Ak sa pôvodné testy zmenia, otvorte svoju kópiu na GitHube a kliknite na **Sync fork → Update branch**. Stránka sa potom obnoví sama.

Odkaz na začiatku súboru `README.md` vedie na pôvodnú stránku. Ak chcete, zmeňte ho na svoju adresu; pri ďalšej aktualizácii však môže GitHub hlásiť konflikt.
