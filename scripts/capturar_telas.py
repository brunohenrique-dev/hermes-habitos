"""Captura os prints do README com o Playwright.

Pré-requisito: API em http://localhost:8000 e front em http://localhost:5173 rodando.
Uso: python scripts/capturar_telas.py
"""

import os
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

URL = "http://localhost:5173"
SAIDA = Path(__file__).resolve().parent.parent / "docs" / "screenshots"


def entrar(page: Page) -> None:
    page.goto(f"{URL}/login")
    page.get_by_role("button", name="Explorar com a conta demo").click()
    page.wait_for_url(f"{URL}/")
    page.get_by_text("Para hoje").wait_for()


def foto(page: Page, nome: str, full: bool = False) -> None:
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1800)  # animações dos gráficos
    if full:  # aumenta a janela até caber a página inteira (o menu lateral acompanha)
        largura = page.viewport_size["width"] if page.viewport_size else 1440
        altura = page.evaluate("document.documentElement.scrollHeight")
        page.set_viewport_size({"width": largura, "height": max(altura, 900)})
        page.wait_for_timeout(600)
    page.screenshot(path=str(SAIDA / nome))
    if full:
        page.set_viewport_size({"width": largura, "height": 900})
    print("ok", nome)


def main() -> None:
    SAIDA.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM"))
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5, locale="pt-BR")
        page = ctx.new_page()
        page.goto(f"{URL}/login")
        foto(page, "01-login.png")
        entrar(page)
        foto(page, "02-hoje.png")
        page.goto(f"{URL}/habitos")
        foto(page, "03-habitos.png")
        page.get_by_role("button", name="Novo hábito").click()
        page.get_by_label("Nome").fill("Estudar inglês")
        page.get_by_role("button", name="Dias fixos").click()
        page.get_by_role("button", name="Idiomas").click()
        foto(page, "04-novo-habito.png")
        page.keyboard.press("Escape")
        page.get_by_role("link", name="Estudar programação").click()
        page.get_by_text("Último ano").wait_for()
        foto(page, "05-detalhe-habito.png", full=True)
        page.goto(f"{URL}/metas")
        foto(page, "06-metas.png", full=True)
        page.goto(f"{URL}/estatisticas")
        foto(page, "07-estatisticas-semana.png", full=True)
        page.get_by_role("tab", name="Mês").click()
        foto(page, "08-estatisticas-mes.png", full=True)
        page.goto(f"{URL}/conquistas")
        foto(page, "09-conquistas.png", full=True)

        mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="pt-BR",
                                     is_mobile=True, has_touch=True)  # fmt: skip
        m = mobile.new_page()
        entrar(m)
        foto(m, "10-mobile-hoje.png")
        m.goto(f"{URL}/estatisticas")
        foto(m, "11-mobile-estatisticas.png")
        browser.close()


if __name__ == "__main__":
    main()
