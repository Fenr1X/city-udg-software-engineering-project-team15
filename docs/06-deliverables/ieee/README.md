# Report typesetting

The canonical manuscript is [final-report.md](../final-report.md). `scripts/build-report.py` generates the matching HTML, word count and `final-report.tex`. The [PDF](../final-report.pdf) is compiled from that TeX using the unmodified **IEEEtran 1.8b**, `journal,compsoc` layout (10 pt, two columns), intended for a CS5351 course review manuscript. This does not imply IEEE submission or instructor acceptance. Final author spelling, personal statements and owner review remain pending.

Class source: [CTAN IEEEtran package](https://ctan.org/pkg/ieeetran?lang=en), downloaded 29 November 2026 from the package ZIP. The accompanying [upstream README](IEEEtran-README.txt) records the license and distribution conditions; `IEEEtran.cls` is unchanged. See the [maintainer documentation](https://www.michaelshell.org/tex/ieeetran/) and [IEEE template selector](https://template-selector.ieee.org/secure/templateSelector/publicationType).

From the repository root:

```powershell
python -m pip install Markdown
python scripts/build-report.py
tectonic docs/06-deliverables/ieee/final-report.tex --keep-logs
Copy-Item docs/06-deliverables/ieee/final-report.pdf docs/06-deliverables/final-report.pdf
```

Alternatively compile with XeLaTeX twice inside this directory. The build uses Windows fonts Palatino Linotype, Arial, Consolas and SimSun (for Chinese member names). On another OS install suitable fonts or replace those four font declarations in the generator, then regenerate and inspect the PDF. Ordinary PDF readers need no fonts or TeX installed.

The verified local compiler is Tectonic 0.17.0. Its first run downloads TeX support files. This Windows installation needed a forward-slash `TECTONIC_CACHE_DIR` path to avoid a default-cache rename error; the [official cache instructions](https://tectonic-typesetting.github.io/book/latest/getting-started/first-document.html) explain this setting. Local tool binaries, downloaded cache and compile logs are excluded from the submission ZIP. Only the final PDF at the parent directory is packaged; the TeX source, class and license stay here.
