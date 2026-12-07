/* =========================================================
   DADOS DO ESCRITÓRIO: troque aqui e o site inteiro acompanha
   ========================================================= */
const NEGOCIO = {
  nome: 'Dr. Rafael',                  // como a mensagem do WhatsApp chama o advogado
  whatsapp: '5562991616072',           // só números: 55 + DDD + número
  horario: {
    dias: [1, 2, 3, 4, 5],             // dias abertos: 0 = domingo, 1 = segunda ... 6 = sábado
    abre: '09:00',
    fecha: '18:00',
  },
};

/* Vídeo da abertura (opcional): sequência de imagens que toca com a rolagem.
   total: 0 = sem vídeo (só a balança se desenhando).
   Para usar: gere os quadros com ferramentas/extrair-frames.ps1 e coloque em assets/frames/. */
const ABERTURA = {
  fimVideo: 0.78,                                // parte da rolagem dedicada ao vídeo (0.78 = 78%)
  frames: {
    total: 160,
    desktop: 'assets/frames/desktop/f_{n}.webp', // {n} vira 0001, 0002...
    mobile: 'assets/frames/mobile/f_{n}.webp',
  },
};

(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 760px)').matches;
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (v) => v * v * (3 - 2 * v);

  // ---------- Texto que surge letra por letra / palavra por palavra ----------
  const dividir = (el, modo) => {
    if (el.dataset.dividido) return;
    el.dataset.dividido = '1';
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    let i = 0;
    const percorrer = (pai) => {
      [...pai.childNodes].forEach((no) => {
        if (no.nodeType === 1 && no.nodeName !== 'BR') return percorrer(no);
        if (no.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        no.textContent.split(/(\s+)/).forEach((pedaco) => {
          if (!pedaco) return;
          if (/^\s+$/.test(pedaco)) return frag.appendChild(document.createTextNode(' '));
          const p = document.createElement('span');
          p.className = 'palavra';
          p.setAttribute('aria-hidden', 'true');
          if (modo === 'letras') {
            [...pedaco].forEach((c) => {
              const l = document.createElement('span');
              l.className = 'letra';
              l.style.setProperty('--i', i++);
              l.textContent = c;
              p.appendChild(l);
            });
          } else {
            p.style.setProperty('--i', i++);
            p.textContent = pedaco;
          }
          frag.appendChild(p);
        });
        no.replaceWith(frag);
      });
    };
    percorrer(el);
  };
  if (!reduz) {
    document.querySelectorAll('.titulo-abertura').forEach((el) => dividir(el, 'letras'));
    document.querySelectorAll('.momento .destaque, .secao h2').forEach((el) => dividir(el, 'palavras'));
  }
  // Cascata: cada item do painel entra um pouco depois do anterior
  document.querySelectorAll('.painel').forEach((p) => [...p.children].forEach((c, i) => c.style.setProperty('--o', i)));

  // ---------- Abertura: vídeo (se houver) + balança que se desenha com a rolagem ----------
  const cine = document.querySelector('.cine');
  if (cine) {
    const canvas = cine.querySelector('.cine__canvas');
    const cena = cine.querySelector('.cine__cena');
    const foto = cine.querySelector('.cine__foto');
    const grade = cine.querySelector('.cine__grade');
    const balanca = cine.querySelector('.balanca');
    const luzes = [...cine.querySelectorAll('.cine__luz')];
    const momentos = [...cine.querySelectorAll('.momento')];
    const F = ABERTURA.frames && ABERTURA.frames.total ? ABERTURA.frames : null;
    const fimVideo = F ? ABERTURA.fimVideo : 0;
    const ctx = F ? canvas.getContext('2d') : null;
    const total = F ? F.total : 0;
    const padrao = F ? (celular ? F.mobile : F.desktop) : '';
    const quadros = new Array(total);
    let desenhado = -1, atual = 0, quadroAtual = 0;

    if (F) {
      canvas.classList.add('ativo');
      const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
      const maisProximo = (i) => {
        for (let d = 0; d < total; d++) { if (pronto(i - d)) return i - d; if (pronto(i + d)) return i + d; }
        return -1;
      };
      var desenhar = (i, forcar) => {
        const j = maisProximo(i);
        if (j < 0 || (j === desenhado && !forcar)) return;
        const img = quadros[j];
        const cw = canvas.width, ch = canvas.height;
        const esc = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const w = img.naturalWidth * esc, h = img.naturalHeight * esc;
        ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
        desenhado = j;
      };
      const carregar = (i) => {
        if (quadros[i]) return;
        const img = new Image();
        img.decoding = 'async';
        img.src = padrao.replace('{n}', String(i + 1).padStart(4, '0'));
        img.onload = () => { if (desenhado === -1 || Math.abs(quadroAtual - i) < 2) desenhar(quadroAtual, true); };
        quadros[i] = img;
      };
      carregar(0);
      if (!reduz) {
        // carrega em passadas (1 a cada 8, depois 4, 2, 1) para cobrir o vídeo inteiro cedo
        const fila = [];
        for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
        let k = 0;
        const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
        lote();
      }
      const ajustar = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(canvas.clientWidth * dpr);
        canvas.height = Math.round(canvas.clientHeight * dpr);
        desenhado = -1;
        desenhar(quadroAtual, true);
      };
      addEventListener('resize', ajustar);
      ajustar();
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      return limitar(-r.top / ((cine.offsetHeight - innerHeight) || 1));
    };

    const aplicar = (p) => {
      // 1) Vídeo ocupa a rolagem até fimVideo e "empurra a câmera" no fim
      if (F) {
        quadroAtual = Math.round(limitar(p / fimVideo) * (total - 1));
        desenhar(quadroAtual);
        canvas.style.transform = `scale(${(1 + 0.1 * limitar((p - fimVideo + 0.08) / 0.2)).toFixed(4)})`;
      }
      // 2) Com vídeo: a foto do advogado entra por cima no fim e "assenta" (1.16 → 1), depois avança devagar.
      //    Sem vídeo: fica a cena da balança se desenhando o tempo todo.
      const f = F ? suave(limitar((p - (fimVideo - 0.06)) / 0.14)) : 1;
      const depois = F ? limitar((p - fimVideo) / (1 - fimVideo)) : p;
      const camada = F && foto ? foto : cena;
      camada.style.opacity = f.toFixed(3);
      if (camada !== cena) cena.style.opacity = 0;
      camada.style.setProperty('--zoom', (1 + 0.14 * (1 - f) + (celular ? 0.18 : 0.1) * depois).toFixed(4));
      // a balança se desenha na primeira metade e depois oscila e se equilibra
      const desenho = F ? f : limitar(0.12 + p / 0.55);
      balanca.style.setProperty('--p', desenho.toFixed(4));
      const oscila = Math.sin(p * Math.PI * 3) * 7 * (1 - limitar((p - 0.5) / 0.4));
      balanca.style.setProperty('--inclina', oscila.toFixed(2) + 'deg');
      grade.style.setProperty('--grade-y', (-120 * p).toFixed(1) + 'px');
      // 3) Luzes em parallax, cada uma numa velocidade
      luzes.forEach((l) => {
        const v = parseFloat(l.dataset.vel || 1);
        l.style.transform = `translate3d(${(v * 18 * p).toFixed(2)}vw, ${(-v * 30 * p).toFixed(2)}vh, 0)`;
      });
      // 4) Momentos de texto + leve parallax do painel
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle('ativo', p >= de && (p < ate || (ate >= 1 && p >= 1)));
        const t = limitar((p - de) / ((ate - de) || 1));
        m.style.setProperty('--desloc', `${(40 - 80 * t).toFixed(1)}px`);
      }
      cine.classList.toggle('andou', p > 0.02);
    };

    if (reduz) {
      ((F && foto) || cena).style.opacity = '1';
      balanca.style.setProperty('--p', 1);
      momentos.forEach((m, i) => m.classList.toggle('ativo', i === 0));
    } else {
      // na abertura a balança já começa a se desenhar sozinha, sem esperar a rolagem
      let intro = 0;
      const t0 = performance.now();
      const quadro = (t) => {
        intro = limitar((t - t0 - 300) / 1800);
        const alvo = Math.max(progresso(), 0);
        atual += (alvo - atual) * 0.16;           // suaviza: sensação de filme, não de slide
        if (Math.abs(alvo - atual) < 0.0004) atual = alvo;
        aplicar(atual);
        if (!F && atual < 0.1) balanca.style.setProperty('--p', Math.max(limitar(0.12 + atual / 0.55), suave(intro) * 0.32).toFixed(4));
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    }
  }

  // ---------- Parallax das luzes de fundo das seções ----------
  const luzesFundo = reduz ? [] : [...document.querySelectorAll('.secao .luz')];
  const artes = reduz || celular ? [] : [...document.querySelectorAll('.arte')];
  if (luzesFundo.length || artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -70).toFixed(1)}px, 0) scale(1.1)`;
      }
      for (const l of luzesFundo) {
        const r = l.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        l.style.transform = `translate3d(0, ${(c * parseFloat(l.dataset.vel || 1) * 220).toFixed(1)}px, 0)`;
      }
    };
    addEventListener('scroll', () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  // ---------- Áreas: destaque que passeia (computador) / carrossel (celular) ----------
  const trilho = document.querySelector('.areas');
  const pontos = document.querySelector('.carrossel-pontos');
  if (trilho && pontos) {
    const cartoes = [...trilho.children];
    const centralizar = (c, suaveRolagem) => trilho.scrollTo({ left: c.offsetLeft - trilho.offsetLeft - (trilho.clientWidth - c.offsetWidth) / 2, behavior: suaveRolagem && !reduz ? 'smooth' : 'auto' });
    const botoes = cartoes.map((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Ver ${c.querySelector('h3')?.textContent || 'área ' + (i + 1)}`);
      b.addEventListener('click', () => centralizar(c, true));
      pontos.appendChild(b);
      return b;
    });
    let ativo = 0;
    const marcar = () => {
      const centro = trilho.scrollLeft + trilho.clientWidth / 2;
      let menor = Infinity;
      cartoes.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft - trilho.offsetLeft + c.offsetWidth / 2 - centro);
        if (d < menor) { menor = d; ativo = i; }
      });
      botoes.forEach((b, i) => b.setAttribute('aria-current', i === ativo ? 'true' : 'false'));
    };
    trilho.addEventListener('scroll', () => requestAnimationFrame(marcar), { passive: true });
    addEventListener('resize', marcar);
    marcar();

    if (!reduz) {
      // anda sozinho a cada 3,5 s; pausa quando a pessoa toca, passa o mouse ou a seção sai da tela
      let naTela = false, pausadoAte = 0, destaque = -1;
      new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }, { threshold: 0.35 }).observe(trilho.closest('.secao'));
      const pausar = () => {
        pausadoAte = Date.now() + 7000;
        trilho.classList.remove('rodando');
        cartoes.forEach((c) => c.classList.remove('em-destaque'));
      };
      ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach((ev) => trilho.addEventListener(ev, pausar, { passive: true }));
      pontos.addEventListener('click', pausar);
      cartoes.forEach((c) => c.addEventListener('mouseenter', pausar));
      setInterval(() => {
        const ok = naTela && Date.now() > pausadoAte && !document.hidden;
        trilho.classList.toggle('rodando', ok);
        if (!ok) return;
        if (trilho.scrollWidth > trilho.clientWidth + 4) centralizar(cartoes[(ativo + 1) % cartoes.length], true);
        else {
          destaque = (destaque + 1) % cartoes.length;
          cartoes.forEach((c, i) => c.classList.toggle('em-destaque', i === destaque));
        }
      }, 3500);
    }
  }

  // ---------- WhatsApp: todos os links usam o número do NEGOCIO ----------
  document.querySelectorAll('[data-whats]').forEach((a) => {
    const url = new URL(a.href);
    url.pathname = '/' + NEGOCIO.whatsapp;
    a.href = url.toString();
    a.target = '_blank';
    a.rel = 'noopener';
  });

  // ---------- Ano no rodapé ----------
  document.querySelectorAll('[data-ano]').forEach((el) => (el.textContent = new Date().getFullYear()));

  // ---------- Aberto agora / fechado ----------
  const status = document.querySelector('[data-status]');
  const pontoStatus = document.querySelector('[data-status-ponto]');
  if (status) {
    const { dias, abre, fecha } = NEGOCIO.horario;
    const min = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
    const agora = new Date();
    const m = agora.getHours() * 60 + agora.getMinutes();
    const aberto = dias.includes(agora.getDay()) && m >= min(abre) && m < min(fecha);
    const hora = (h) => { const [a, b] = h.split(':'); return Number(a) + 'h' + (b === '00' ? '' : b); };
    status.textContent = aberto
      ? `Atendendo agora · até as ${hora(fecha)}`
      : `Fora do horário · respondo a partir das ${hora(abre)}`;
    pontoStatus.classList.toggle('aberto', aberto);
  }

  // ---------- Topo: fundo ao rolar + link ativo ----------
  const topo = document.querySelector('.topo');
  const whats = document.querySelector('.whats-flutuante');
  const aoRolar = () => {
    const y = scrollY;
    topo.classList.toggle('rolado', y > 30);
    whats.classList.toggle('mostra', y > innerHeight * 0.5);
    whats.classList.toggle('recolhe', formNaTela); // não cobre o botão "Enviar"
  };
  let formNaTela = false;
  const formEl = document.getElementById('form-caso');
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  const links = [...document.querySelectorAll('.topo__nav a')];
  const obsNav = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      links.forEach((l) => l.classList.toggle('ativo', l.getAttribute('href') === '#' + it.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((l) => { const s = document.querySelector(l.getAttribute('href')); if (s) obsNav.observe(s); });

  // ---------- Menu do celular ----------
  const botaoMenu = document.querySelector('.topo__menu');
  const menu = document.getElementById('menu-movel');
  const fecharMenu = () => {
    botaoMenu.setAttribute('aria-expanded', 'false');
    botaoMenu.setAttribute('aria-label', 'Abrir menu');
    menu.hidden = true;
    document.body.classList.remove('travado');
  };
  botaoMenu.addEventListener('click', () => {
    const abrir = botaoMenu.getAttribute('aria-expanded') !== 'true';
    if (!abrir) return fecharMenu();
    botaoMenu.setAttribute('aria-expanded', 'true');
    botaoMenu.setAttribute('aria-label', 'Fechar menu');
    menu.hidden = false;
    document.body.classList.add('travado');
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', fecharMenu));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) fecharMenu(); });

  // ---------- Aparecer ao rolar ----------
  const revelar = document.querySelectorAll('.revelar');
  // escalona elementos irmãos (cards, cartas, passos)
  revelar.forEach((el) => {
    const irmaos = [...el.parentElement.children].filter((c) => c.classList.contains('revelar'));
    if (irmaos.length > 2) el.style.setProperty('--atraso', irmaos.indexOf(el) * 90 + 'ms');
  });
  if (reduz) revelar.forEach((el) => el.classList.add('visivel'));
  else {
    const obs = new IntersectionObserver((itens) => {
      itens.forEach((it) => {
        if (it.isIntersecting) { it.target.classList.add('visivel'); obs.unobserve(it.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    revelar.forEach((el) => obs.observe(el));
  }

  // ---------- Linha dos passos acompanha a rolagem ----------
  const passos = document.querySelector('.passos');
  if (passos) {
    const atualiza = () => {
      const r = passos.getBoundingClientRect();
      const k = (innerHeight * 0.75 - r.top) / r.height;
      passos.style.setProperty('--progresso', Math.min(Math.max(k, 0), 1).toFixed(3));
    };
    addEventListener('scroll', atualiza, { passive: true });
    atualiza();
  }

  // ---------- Números que sobem ----------
  const contadores = document.querySelectorAll('[data-conta]');
  const obsConta = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      obsConta.unobserve(it.target);
      const el = it.target;
      const fim = parseFloat(el.dataset.conta.replace(',', '.'));
      const casas = el.dataset.conta.includes(',') ? 1 : 0;
      if (reduz) return;
      const t0 = performance.now();
      const anima = (t) => {
        const k = Math.min((t - t0) / 1400, 1);
        const v = 1 + (fim - 1) * (1 - Math.pow(1 - k, 3));
        el.textContent = v.toFixed(casas).replace('.', ',');
        if (k < 1) requestAnimationFrame(anima);
      };
      requestAnimationFrame(anima);
    });
  }, { threshold: 0.6 });
  contadores.forEach((c) => obsConta.observe(c));

  // ---------- Cartas de dúvidas ----------
  document.querySelectorAll('.carta').forEach((c) => {
    c.addEventListener('click', () => {
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });

  // ---------- Formulário "Fale comigo" ----------
  // Confere os campos e abre o WhatsApp do escritório com a mensagem pronta.
  const form = document.getElementById('form-caso');
  if (form) {
    const status = form.querySelector('.form-status');
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ''}`; };
    form.querySelectorAll('[required]').forEach((c) => c.addEventListener('input', () => c.closest('.campo').classList.remove('erro')));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valido = true;
      form.querySelectorAll('[required]').forEach((c) => {
        const ok = c.type === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim()) : c.value.trim().length > 1;
        c.closest('.campo').classList.toggle('erro', !ok);
        if (!ok) valido = false;
      });
      if (!valido) return avisar('Confira os campos destacados.', 'falha');
      const d = Object.fromEntries(new FormData(form));
      const linhas = [
        `Olá, ${NEGOCIO.nome}! Meu nome é ${d.nome.trim()}.`,
        `Assunto: ${d.area}.`,
        d.mensagem.trim() ? `O que aconteceu: ${d.mensagem.trim()}` : '',
        `E-mail: ${d.email.trim()} · WhatsApp: ${d.telefone.trim()}`,
      ].filter(Boolean);
      window.open(`https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(linhas.join('\n'))}`, '_blank', 'noopener');
      avisar('Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.', 'ok');
    });
  }
})();
