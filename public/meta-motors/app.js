/* =========================================================
   META MOTORS — interações do site
   Edite STORE e CARS para personalizar a loja.
   ========================================================= */
(() => {
  'use strict';

  /* ---------------- Configurações da loja ---------------- */
  const STORE = {
    name: 'META MOTORS',
    whatsapp: '5511999999999',           // apenas números, com DDI + DDD
    phone: '+55 (11) 99999-9999',
    email: 'contato@metamotors.com.br',
    city: 'São Paulo, SP',
    address: 'Av. das Nações Unidas, 1000 — São Paulo, SP',
  };

  /* ---------------- Imagens ----------------
     Fotos hospedadas no Unsplash. Se alguma não carregar,
     o site mostra automaticamente uma ilustração no lugar. */
  const U = (id, w = 1400) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
  const IMG = {
    hero1: U('photo-1492144534655-ae79c964c9d7', 2000),
    hero2: U('photo-1618843479313-40f8afb4b4d8', 2000),
    hero3: U('photo-1503376780353-7e6692767b70', 2000),
    rear: U('photo-1503376780353-7e6692767b70', 1400),
    about: U('photo-1617814076367-b759c7d7e738', 1200),
    cta: U('photo-1580273916550-e323be2ae537', 1600),
  };
  /* Vistas de detalhe geradas a partir da mesma foto (recorte por ponto focal) */
  const VIEWS = [[0.35, 0.6, 1.9], [0.68, 0.55, 1.9], [0.5, 0.5, 1.35]];
  const view = (src, [x, y, z]) => src.replace(/w=\d+/, 'w=1200') + `&h=750&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}`;

  /* ---------------- Estoque ---------------- */
  const CARS = [
    { id: 'bmw-m5', brand: 'BMW', model: 'M5 Competition', version: '4.4 V8 Biturbo xDrive', type: 'Sedã', year: 2021, km: 28000, price: 789900, fuel: 'Gasolina', gear: 'Automático', hp: 625, color: 'Cinza Frozen', img: U('photo-1555215695-3004980ad54e', 900), tags: ['Destaque'], featured: 1, tint: '#cbd5e1',
      features: ['Bancos M Carbon', 'Head-up display', 'Som Bowers & Wilkins', 'Driving Assistant Pro', 'Rodas 20"', 'Modo M1/M2'] },
    { id: 'amg-gtr', brand: 'Mercedes-AMG', model: 'GT R', version: '4.0 V8 Biturbo', type: 'Coupé', year: 2020, km: 12000, price: 1290000, fuel: 'Gasolina', gear: 'Automático', hp: 585, color: 'Cinza Designo Magno', img: U('photo-1618843479313-40f8afb4b4d8', 900), tags: ['Destaque', 'Exclusivo'], featured: 2, tint: '#6b7280',
      features: ['Controle de tração em 9 níveis', 'Eixo traseiro esterçante', 'Freios de carbono-cerâmica', 'Bancos AMG Performance', 'Som Burmester'] },
    { id: 'camry', brand: 'Toyota', model: 'Camry XLE Hybrid', version: '2.5 Híbrido', type: 'Sedã', year: 2023, km: 15000, price: 279900, fuel: 'Híbrido', gear: 'CVT', hp: 218, color: 'Cinza Celestial', img: U('photo-1621007947382-bb3c3994e3fb', 900), tags: ['Econômico'], featured: 3, tint: '#6b7280',
      features: ['Toyota Safety Sense', 'Head-up display', 'Carregador por indução', 'Bancos em couro', 'Som JBL'] },
    { id: 'panamera', brand: 'Porsche', model: 'Panamera 4', version: '2.9 V6 Biturbo PDK', type: 'Sedã', year: 2022, km: 19000, price: 869900, fuel: 'Gasolina', gear: 'PDK', hp: 330, color: 'Preto Jet', img: U('photo-1503376780353-7e6692767b70', 900), tags: ['Destaque'], featured: 4, tint: '#111827',
      features: ['Suspensão a ar', 'Sport Chrono', 'Teto panorâmico', 'Som Bose', 'Bancos com ventilação'] },
    { id: 'rs7', brand: 'Audi', model: 'RS 7 Sportback', version: '4.0 V8 TFSI quattro', type: 'Sedã', year: 2022, km: 14000, price: 1049000, fuel: 'Gasolina', gear: 'Tiptronic', hp: 600, color: 'Cinza Nardo', img: U('photo-1606152421802-db97b9c7a11b', 900), tags: ['Novo'], featured: 5, tint: '#9ca3af',
      features: ['Faróis Laser HD Matrix', 'Tração quattro', 'Virtual Cockpit Plus', 'Som Bang & Olufsen', 'Rodas 22"'] },
    { id: 'bmw-m4', brand: 'BMW', model: 'M4 Competition', version: '3.0 Biturbo', type: 'Coupé', year: 2023, km: 9000, price: 829900, fuel: 'Gasolina', gear: 'Automático', hp: 510, color: 'Vermelho Toronto', img: U('photo-1617531653332-bd46c24f2068', 900), tags: ['Destaque', 'Novo'], featured: 6, tint: '#b91c1c',
      features: ['Teto em fibra de carbono', 'M Drive Professional', 'Faróis Laserlight', 'Som Harman Kardon', 'Bancos M'] },
    { id: 'mclaren', brand: 'McLaren', model: '720S', version: '4.0 V8 Biturbo', type: 'Superesportivo', year: 2019, km: 6500, price: 2890000, fuel: 'Gasolina', gear: 'Automático', hp: 720, color: 'Branco Glacier', img: U('photo-1542362567-b07e54358753', 900), tags: ['Exclusivo'], featured: 7, tint: '#e5e7eb',
      features: ['Proactive Chassis Control II', 'Portas diédricas', 'Painel dobrável', 'Câmera 360°', 'Freios de carbono-cerâmica'] },
    { id: 'mustang', brand: 'Ford', model: 'Mustang GT Premium', version: '5.0 V8', type: 'Coupé', year: 2019, km: 34000, price: 389900, fuel: 'Gasolina', gear: 'Automático', hp: 466, color: 'Cinza Magnetic', img: U('photo-1494976388531-d1058494cdd8', 900), tags: [], featured: 8, tint: '#4b5563',
      features: ['MagneRide', 'Escape ativo', 'Painel digital 12"', 'Launch control', 'Bancos climatizados'] },
    { id: 'camaro', brand: 'Chevrolet', model: 'Camaro ZL1', version: '6.2 V8 Supercharged', type: 'Coupé', year: 2019, km: 21000, price: 489900, fuel: 'Gasolina', gear: 'Automático', hp: 650, color: 'Prata Switchblade', img: U('photo-1492144534655-ae79c964c9d7', 900), tags: ['Exclusivo'], featured: 9, tint: '#9ca3af',
      features: ['Magnetic Ride Control', 'Bancos Recaro', 'Som Bose', 'Performance Data Recorder', 'Head-up display'] },
    { id: 'ferrari-488', brand: 'Ferrari', model: '488 GTB', version: '3.9 V8 Biturbo', type: 'Superesportivo', year: 2018, km: 11000, price: 2390000, fuel: 'Gasolina', gear: 'F1 DCT', hp: 670, color: 'Rosso Corsa', img: U('photo-1606220838315-056192d5e927', 900), tags: ['Exclusivo'], featured: 10, tint: '#b91c1c',
      features: ['Manettino', 'Side Slip Control', 'Freios de carbono-cerâmica', 'Volante com LEDs', 'Bancos racing'] },
    { id: 'ferrari-458', brand: 'Ferrari', model: '458 Speciale', version: '4.5 V8 aspirado', type: 'Superesportivo', year: 2015, km: 8200, price: 3190000, fuel: 'Gasolina', gear: 'F1 DCT', hp: 605, color: 'Giallo Modena', img: U('photo-1503736334956-4c8f8e92946d', 900), tags: ['Raridade'], featured: 11, tint: '#eab308',
      features: ['Edição de colecionador', 'Aerodinâmica ativa', 'Interior em Alcantara', 'Histórico completo de revisões'] },
    { id: 'rs6', brand: 'Audi', model: 'RS 6 Avant', version: '4.0 V8 TFSI quattro', type: 'Perua', year: 2016, km: 52000, price: 489900, fuel: 'Gasolina', gear: 'Tiptronic', hp: 560, color: 'Preto Mythos', img: U('photo-1606664515524-ed2f786a0bd6', 900), tags: [], featured: 12, tint: '#111827',
      features: ['Tração quattro', 'Suspensão DRC', 'Bancos em couro Valcona', 'Som Bose', 'Teto solar'] },
    { id: 'crv', brand: 'Honda', model: 'CR-V EXL', version: '2.0 i-VTEC AWD', type: 'SUV', year: 2016, km: 64000, price: 119900, fuel: 'Flex', gear: 'Automático', hp: 155, color: 'Branco Tafetá', img: U('photo-1519641471654-76ce0107ad1b', 900), tags: ['Econômico'], featured: 13, tint: '#f3f4f6',
      features: ['Tração AWD', 'Teto solar', 'Bancos em couro', 'Câmera de ré', 'Piloto automático'] },
    { id: 'golf-gti', brand: 'Volkswagen', model: 'Golf GTI', version: '2.0 TSI', type: 'Hatch', year: 2013, km: 78000, price: 99900, fuel: 'Gasolina', gear: 'DSG', hp: 211, color: 'Preto Ninja', img: U('photo-1471444928139-48c5bf5173f8', 900), tags: [], featured: 14, tint: '#1f2937',
      features: ['Bancos xadrez', 'Diferencial XDS', 'Teto solar', 'Rodas 18"'] },
  ];

  const TESTIMONIALS = [
    { name: 'Ana Ribeiro', car: 'Comprou um BMW M5', text: 'Experiência incrível! O carro estava em perfeito estado e o atendimento foi impecável do início ao fim.', color: '#e11d2a' },
    { name: 'Rafael Souza', car: 'Comprou um Audi RS 6', text: 'Equipe profissional e processo muito tranquilo. Financiamento aprovado no mesmo dia. Recomendo!', color: '#0f172a' },
    { name: 'Juliana Martins', car: 'Trocou seu SUV', text: 'Melhor concessionária da cidade. Avaliaram meu usado de forma justa e transparente. Voltarei com certeza!', color: '#7c3aed' },
    { name: 'Carlos Mendes', car: 'Comprou um Porsche Panamera', text: 'Realizei um sonho. Laudo completo, histórico de revisões e uma entrega digna de cinema.', color: '#0891b2' },
    { name: 'Fernanda Lima', car: 'Comprou um Camry Hybrid', text: 'Atendimento atencioso pelo WhatsApp, test drive agendado em minutos e zero burocracia.', color: '#16a34a' },
    { name: 'Marcelo Andrade', car: 'Cliente desde 2016', text: 'Já é o terceiro carro que compro na META MOTORS. Confiança e pós-venda de primeira.', color: '#ea580c' },
  ];

  const FAQ = [
    ['Os veículos possuem garantia?', 'Sim. Todos os seminovos passam por inspeção de 150 itens, laudo cautelar aprovado e contam com garantia mecânica de 3 meses, extensível para até 24 meses.'],
    ['Como funciona o financiamento?', 'Trabalhamos com os principais bancos do país. Você simula no site, envia seus dados e recebe a aprovação em poucas horas, com entrada a partir de 10% e prazo de até 60 meses.'],
    ['Aceitam meu carro usado na troca?', 'Aceitamos! Avaliamos seu veículo pelo melhor valor de mercado e o valor pode ser usado como parte do pagamento. Use o formulário de avaliação para receber uma proposta.'],
    ['Posso agendar um test drive?', 'Claro. Escolha o veículo, a data e o horário pelo botão "Agendar Test Drive". Confirmamos seu agendamento pelo WhatsApp.'],
    ['Vocês entregam em outras cidades?', 'Sim, realizamos entregas para todo o Brasil com transporte em caminhão cegonha fechado e seguro incluso.'],
    ['Quais documentos preciso para comprar?', 'RG, CPF, comprovante de residência e, para financiamento, comprovante de renda. Nossa equipe cuida de toda a transferência e documentação.'],
  ];

  const HERO = [
    { img: IMG.hero1, tag: 'Dirija o seu sonho', title: 'Carros de Luxo<br/>para um <span>Futuro Melhor</span>', text: 'Explore nossa coleção premium de veículos e viva uma experiência incomparável em desempenho, conforto e estilo.' },
    { img: IMG.hero2, tag: 'Coleção exclusiva', title: 'Esportivos que<br/><span>aceleram</span> emoções', text: 'Máquinas lendárias, revisadas e prontas para a estrada. Agende seu test drive hoje mesmo.' },
    { img: IMG.hero3, tag: 'Financiamento facilitado', title: 'Seu próximo carro<br/>em até <span>60x</span>', text: 'Entrada a partir de 10%, aprovação rápida e as melhores taxas dos principais bancos parceiros.' },
  ];

  /* ---------------- Ícones (SVG inline) ---------------- */
  const P = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
    heart: '<path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 0 1 12 6a5 5 0 0 1 7.5 6.6z"/>',
    car: '<path d="M5 17H3v-5l2-5h11l3 4h2a1 1 0 0 1 1 1v5h-2"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M9.5 17h5M5 11h14"/>',
    carFront: '<path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.6L19 11"/><rect x="3" y="11" width="18" height="6" rx="2"/><path d="M5 17v2M19 17v2"/><circle cx="7.5" cy="14" r="1"/><circle cx="16.5" cy="14" r="1"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    headset: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 15a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2zM3 15a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2z"/><path d="M18 17v1a3 3 0 0 1-3 3h-3"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2.8 2.8 0 0 0-4 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a5 5 0 0 1 6 -.8l.5.3a2.6 2.6 0 0 0 1.9.3L21 5"/><path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1.4 1.4 0 0 0 2-2M3 4h8"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14v4M8 18h.01M12 18h.01"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3z"/><path d="M14.7 6.3 17 4l3 3-2.3 2.3"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a4 4 0 0 1-4 4M7 5H4v2a4 4 0 0 0 4 4"/>',
    chevLeft: '<path d="m15 18-6-6 6-6"/>',
    chevRight: '<path d="m9 18 6-6-6-6"/>',
    chevUp: '<path d="m18 15-6-6-6 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    pin: '<path d="M12 22s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    gauge: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
    fuel: '<path d="M3 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18M2 22h14M15 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-3-3"/><path d="M6 7h6"/>',
    gear: '<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v8M12 8v8M18 8v4H6"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2c0-.5-.2-1-.5-1.3a1.7 1.7 0 0 1 1.3-2.7H17a5 5 0 0 0 5-5c0-5-4.5-9-10-9z"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    whats: '<path fill="currentColor" stroke="none" d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.6.7.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.7 0-3.4-.5-4.9-1.3l-.4-.2-3.6.9 1-3.5-.2-.4A9.7 9.7 0 0 1 2.3 12 9.8 9.8 0 0 1 12 2.2a9.8 9.8 0 0 1 9.8 9.8 9.8 9.8 0 0 1-9.8 9.8zM12 0C5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6A12 12 0 0 0 24 12 12 12 0 0 0 12 0z"/>',
    facebook: '<path fill="currentColor" stroke="none" d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>',
    youtube: '<path fill="currentColor" stroke="none" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z"/>',
    linkedin: '<path fill="currentColor" stroke="none" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.9-1.8-2.9s-2 1.4-2 2.8V21h-4z"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
  const ico = (name) => `<i data-icon="${name}">${icon(name)}</i>`;
  const paintIcons = (root = document) => root.querySelectorAll('i[data-icon]:empty').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });

  /* ---------------- Utilitários ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const brl2 = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = (v) => v.toLocaleString('pt-BR');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('mm-' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('mm-' + k, JSON.stringify(v)); } catch {} },
  };
  const waLink = (msg) => `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(msg)}`;
  const protocol = () => 'MM' + Date.now().toString(36).toUpperCase().slice(-6);
  const pmt = (pv, i, n) => (i === 0 ? pv / n : (pv * i) / (1 - Math.pow(1 + i, -n)));

  /* Ilustração SVG usada quando uma foto não carrega */
  const fallbackSVG = (tint = '#d4d4d8', label = '') => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs><radialGradient id="g" cx="50%" cy="70%" r="70%"><stop offset="0" stop-color="#2a2a30"/><stop offset="1" stop-color="#0b0b0d"/></radialGradient>
      <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint}"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient></defs>
      <rect width="800" height="500" fill="url(#g)"/>
      <ellipse cx="400" cy="372" rx="300" ry="18" fill="#000" opacity=".7"/>
      <path d="M118 330c-6-30 6-52 40-60l92-20c40-36 92-62 160-64 74-2 132 26 176 66l70 12c30 6 46 26 44 58l-4 18H124z" fill="url(#b)"/>
      <path d="M268 250c34-30 80-48 140-48 56 0 98 18 132 48z" fill="#0b0b0d" opacity=".75"/>
      <rect x="640" y="300" width="44" height="8" rx="4" fill="#e11d2a"/>
      <circle cx="240" cy="352" r="42" fill="#0b0b0d"/><circle cx="240" cy="352" r="24" fill="#3f3f46"/>
      <circle cx="580" cy="352" r="42" fill="#0b0b0d"/><circle cx="580" cy="352" r="24" fill="#3f3f46"/>
      <text x="400" y="440" font-family="Arial" font-size="22" font-weight="700" fill="#ffffff" opacity=".35" text-anchor="middle">${esc(label)}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  const setImg = (img, src, tint, label) => {
    img.addEventListener('error', function onErr() { img.removeEventListener('error', onErr); img.src = fallbackSVG(tint, label); }, { once: true });
    img.src = src;
  };
  // Aplica fallback em qualquer <img> do site que falhar
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = fallbackSVG(t.dataset.tint || '#52525b', t.dataset.label || ''); }
  }, true);

  /* ---------------- Toasts ---------------- */
  const toast = (msg, type = 'ok') => {
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `${ico(type === 'ok' ? 'check' : 'x')}<div>${msg}</div>`;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('is-out'); el.addEventListener('animationend', () => el.remove()); }, 3600);
  };

  /* ---------------- Estado ---------------- */
  const state = {
    favs: new Set(store.get('favs', [])),
    compare: [],
    filters: { brand: '', type: '', price: '', q: '', onlyFavs: false },
    sort: 'featured',
    limit: 8,
  };

  /* =========================================================
     HEADER / NAV
     ========================================================= */
  const header = $('#header');
  const nav = $('#nav');
  const burger = $('#burger');
  const toggleMenu = (open) => {
    const o = open ?? !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', o);
    burger.setAttribute('aria-expanded', o);
    document.body.classList.toggle('no-scroll', o);
  };
  burger.addEventListener('click', () => toggleMenu());
  $$('.nav__link').forEach((a) => a.addEventListener('click', () => toggleMenu(false)));

  const sections = ['inicio', 'sobre', 'estoque', 'servicos', 'depoimentos', 'contato'].map((id) => document.getElementById(id));
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 30);
    $('#toTop').classList.toggle('is-on', y > 700);
    let current = 'inicio';
    sections.forEach((s) => { if (s && s.getBoundingClientRect().top < window.innerHeight * 0.35) current = s.id; });
    $$('.nav__link').forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + current));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  $('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* =========================================================
     HERO SLIDER
     ========================================================= */
  let heroIdx = 0, heroTimer;
  const heroSlides = $('#heroSlides');
  const heroDots = $('#heroDots');
  HERO.forEach((s, i) => {
    const d = document.createElement('div');
    d.className = 'hero__slide' + (i === 0 ? ' is-on' : '');
    const img = document.createElement('img');
    img.alt = ''; img.dataset.tint = '#1f2937';
    if (i > 0) img.loading = 'lazy';
    setImg(img, s.img, '#1f2937', '');
    d.appendChild(img);
    heroSlides.appendChild(d);
    const dot = document.createElement('button');
    dot.className = 'hero__dot' + (i === 0 ? ' is-on' : '');
    dot.setAttribute('aria-label', `Slide ${i + 1}`);
    dot.addEventListener('click', () => goHero(i));
    heroDots.appendChild(dot);
  });
  const goHero = (i) => {
    heroIdx = (i + HERO.length) % HERO.length;
    $$('.hero__slide').forEach((s, k) => s.classList.toggle('is-on', k === heroIdx));
    $$('.hero__dot').forEach((d, k) => { d.classList.remove('is-on', 'is-done'); void d.offsetWidth; if (k === heroIdx) d.classList.add('is-on'); else if (k < heroIdx) d.classList.add('is-done'); });
    const s = HERO[heroIdx];
    ['#heroTag', '#heroTitle', '#heroText'].forEach((sel) => { const el = $(sel); el.classList.remove('hero-fade'); void el.offsetWidth; el.classList.add('hero-fade'); });
    $('#heroTag').textContent = s.tag;
    $('#heroTitle').innerHTML = s.title;
    $('#heroText').textContent = s.text;
    clearTimeout(heroTimer);
    heroTimer = setTimeout(() => goHero(heroIdx + 1), 7000);
  };
  heroTimer = setTimeout(() => goHero(1), 7000);

  /* =========================================================
     IMAGENS ESTÁTICAS
     ========================================================= */
  $$('img[data-img]').forEach((img) => setImg(img, IMG[img.dataset.img], '#27272a', ''));
  $$('[data-store]').forEach((el) => { el.textContent = STORE[el.dataset.store]; });
  $$('[data-tel]').forEach((a) => { a.href = 'tel:' + STORE.phone.replace(/[^\d+]/g, ''); });
  $$('[data-mail]').forEach((a) => { a.href = 'mailto:' + STORE.email; });
  $$('[data-whats]').forEach((a) => { a.href = waLink(`Olá, ${STORE.name}! Gostaria de mais informações.`); a.target = '_blank'; a.rel = 'noopener'; });
  $('#year').textContent = new Date().getFullYear();

  /* =========================================================
     BUSCA E ESTOQUE
     ========================================================= */
  const brands = [...new Set(CARS.map((c) => c.brand))].sort();
  const types = [...new Set(CARS.map((c) => c.type))];
  brands.forEach((b) => $('#fBrand').insertAdjacentHTML('beforeend', `<option>${esc(b)}</option>`));
  types.forEach((t) => $('#fType').insertAdjacentHTML('beforeend', `<option>${esc(t)}</option>`));

  const chipsEl = $('#typeChips');
  const renderChips = () => {
    const f = state.filters;
    const list = [['', 'Todos', CARS.length], ...types.map((t) => [t, t, CARS.filter((c) => c.type === t).length])];
    chipsEl.innerHTML = list.map(([v, l, n]) => `<button class="chip ${!f.onlyFavs && f.type === v ? 'is-on' : ''}" data-type="${esc(v)}">${esc(l)}<small>${n}</small></button>`).join('')
      + `<button class="chip ${f.onlyFavs ? 'is-on' : ''}" data-favs="1">♥ Favoritos<small>${state.favs.size}</small></button>`;
  };
  chipsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.favs) { state.filters.onlyFavs = !state.filters.onlyFavs; }
    else { state.filters.onlyFavs = false; state.filters.type = b.dataset.type; $('#fType').value = b.dataset.type; }
    state.limit = 8; renderCars();
  });

  const filtered = () => {
    const f = state.filters;
    const q = f.q.trim().toLowerCase();
    let list = CARS.filter((c) => {
      if (f.onlyFavs && !state.favs.has(c.id)) return false;
      if (f.brand && c.brand !== f.brand) return false;
      if (f.type && c.type !== f.type) return false;
      if (f.price) { const [a, b] = f.price.split('-').map(Number); if (c.price < a || c.price > b) return false; }
      if (q && !`${c.brand} ${c.model} ${c.version} ${c.type} ${c.fuel} ${c.year}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const s = state.sort;
    list.sort((a, b) => s === 'price-asc' ? a.price - b.price : s === 'price-desc' ? b.price - a.price : s === 'year-desc' ? b.year - a.year || a.km - b.km : s === 'km-asc' ? a.km - b.km : a.featured - b.featured);
    return list;
  };

  const carCard = (c, i) => {
    const fav = state.favs.has(c.id);
    const inCmp = state.compare.includes(c.id);
    const tags = c.tags.map((t) => `<span class="tag ${t === 'Destaque' || t === 'Exclusivo' ? 'tag--red' : ''}">${esc(t)}</span>`).join('');
    const installment = pmt(c.price * 0.7, 0.0149, 48);
    return `<article class="car" data-id="${c.id}" tabindex="0" style="animation-delay:${(i % 8) * 60}ms" aria-label="${esc(c.brand + ' ' + c.model)}">
      <div class="car__img"><img alt="${esc(c.brand + ' ' + c.model)}" loading="lazy" data-tint="${c.tint}" data-label="${esc(c.brand)}" src="${c.img}" /></div>
      <div class="car__top"><div class="car__tags">${tags}</div>
        <button class="fav ${fav ? 'is-on' : ''}" data-fav="${c.id}" aria-label="${fav ? 'Remover dos' : 'Adicionar aos'} favoritos" aria-pressed="${fav}">${ico('heart')}</button></div>
      <div class="car__body">
        <div class="car__compare"><button class="cmp-toggle ${inCmp ? 'is-on' : ''}" data-cmp="${c.id}">${ico(inCmp ? 'check' : 'layers')} ${inCmp ? 'Comparando' : 'Comparar'}</button></div>
        <h3 class="car__name">${esc(c.brand === 'Mercedes-Benz' ? 'Mercedes ' + c.model : c.brand + ' ' + c.model)}</h3>
        <div class="car__meta"><span>${ico('calendar')}${c.year}</span><span>${ico('gauge')}${num(c.km)} km</span><span>${ico('fuel')}${esc(c.fuel)}</span></div>
        <div class="car__foot"><div class="car__price">${brl(c.price)}<small>ou 48x de ${brl(installment)}*</small></div><span class="car__go">${ico('arrow')}</span></div>
      </div>
    </article>`;
  };

  const renderCars = () => {
    const list = filtered();
    const shown = list.slice(0, state.limit);
    $('#carGrid').innerHTML = shown.map(carCard).join('');
    $('#emptyState').hidden = list.length > 0;
    $('#loadMore').hidden = list.length <= state.limit;
    const f = state.filters;
    const active = f.brand || f.type || f.price || f.q || f.onlyFavs;
    $('#clearFilters').hidden = !active;
    $('#resultsInfo').innerHTML = `Exibindo <b>${shown.length}</b> de <b>${list.length}</b> ${list.length === 1 ? 'veículo' : 'veículos'}${active ? ' para os filtros selecionados' : ' disponíveis'}`;
    $('#viewAll').innerHTML = state.limit >= list.length && list.length > 8 ? `Mostrar menos ${ico('chevUp')}` : `Ver todos os carros ${ico('arrow')}`;
    renderChips();
  };

  const applySearch = () => {
    state.filters.brand = $('#fBrand').value;
    state.filters.type = $('#fType').value;
    state.filters.price = $('#fPrice').value;
    state.filters.onlyFavs = false;
    state.limit = 8;
    renderCars();
  };
  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault(); applySearch();
    document.getElementById('estoque').scrollIntoView({ behavior: 'smooth' });
    const n = filtered().length;
    toast(n ? `${n} ${n === 1 ? 'veículo encontrado' : 'veículos encontrados'}` : 'Nenhum veículo com esses filtros', n ? 'ok' : 'err');
  });
  ['#fBrand', '#fType', '#fPrice'].forEach((s) => $(s).addEventListener('change', applySearch));
  let qTimer;
  $('#qText').addEventListener('input', (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { state.filters.q = e.target.value; state.limit = 8; renderCars(); }, 180); });
  $('#sortBy').addEventListener('change', (e) => { state.sort = e.target.value; renderCars(); });
  $('#loadMore').addEventListener('click', () => { state.limit += 8; renderCars(); });
  $('#viewAll').addEventListener('click', () => { const total = filtered().length; state.limit = state.limit >= total ? 8 : total; renderCars(); });
  const resetFilters = () => {
    state.filters = { brand: '', type: '', price: '', q: '', onlyFavs: false };
    ['#fBrand', '#fType', '#fPrice', '#qText'].forEach((s) => { $(s).value = ''; });
    state.limit = 8; renderCars();
  };
  $('#clearFilters').addEventListener('click', resetFilters);
  $('#emptyReset').addEventListener('click', resetFilters);

  /* Favoritos e comparação */
  const updateFavBadge = () => { const b = $('#favCount'); b.textContent = state.favs.size; b.classList.toggle('is-on', state.favs.size > 0); };
  const toggleFav = (id) => {
    const car = CARS.find((c) => c.id === id);
    if (state.favs.has(id)) { state.favs.delete(id); toast(`${car.model} removido dos favoritos`); }
    else { state.favs.add(id); toast(`${car.model} salvo nos favoritos ♥`); }
    store.set('favs', [...state.favs]);
    updateFavBadge();
  };
  const toggleCompare = (id) => {
    const i = state.compare.indexOf(id);
    if (i >= 0) state.compare.splice(i, 1);
    else {
      if (state.compare.length >= 3) { toast('Compare até 3 veículos por vez', 'err'); return; }
      state.compare.push(id);
    }
    renderCompareBar();
  };
  const renderCompareBar = () => {
    const bar = $('#compareBar');
    bar.hidden = state.compare.length === 0;
    document.body.classList.toggle('has-compare', state.compare.length > 0);
    $('#compareItems').innerHTML = state.compare.map((id) => { const c = CARS.find((x) => x.id === id); return `<div class="cmp-item"><img src="${c.img}" alt="" data-tint="${c.tint}" /><span>${esc(c.brand)} ${esc(c.model)}</span><button data-rm="${id}" aria-label="Remover">${ico('x')}</button></div>`; }).join('');
    $('#compareOpen').disabled = state.compare.length < 2;
    $('#compareOpen').innerHTML = state.compare.length < 2 ? 'Adicione mais 1' : `Comparar (${state.compare.length}) ${ico('arrow')}`;
  };
  $('#compareItems').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { toggleCompare(b.dataset.rm); renderCars(); } });
  $('#compareClear').addEventListener('click', () => { state.compare = []; renderCompareBar(); renderCars(); });
  $('#compareOpen').addEventListener('click', openCompare);

  $('#carGrid').addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); fav.classList.add('pop'); renderCars(); return; }
    const cmp = e.target.closest('[data-cmp]');
    if (cmp) { e.stopPropagation(); toggleCompare(cmp.dataset.cmp); renderCars(); return; }
    const card = e.target.closest('.car');
    if (card) openDetail(card.dataset.id);
  });
  $('#carGrid').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('car')) openDetail(e.target.dataset.id); });
  $('#favToggle').addEventListener('click', () => {
    if (!state.favs.size) { toast('Você ainda não tem favoritos. Toque no ♥ de um carro.', 'err'); return; }
    state.filters.onlyFavs = true; state.limit = 99; renderCars();
    document.getElementById('estoque').scrollIntoView({ behavior: 'smooth' });
  });

  /* =========================================================
     MODAL
     ========================================================= */
  const modal = $('#modal');
  const modalContent = $('#modalContent');
  let lastFocus = null, modalCleanup = null;
  const openModal = (html, variant = '') => {
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    lastFocus = document.activeElement;
    modal.className = 'modal is-open' + (variant ? ' modal--' + variant : '');
    modalContent.innerHTML = html;
    paintIcons(modalContent);
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    modalContent.scrollTop = 0; $('.modal__dialog').scrollTop = 0;
    setTimeout(() => (modalContent.querySelector('input,select,button') || $('.modal__close')).focus({ preventScroll: true }), 60);
  };
  const closeModal = () => {
    if (!modal.classList.contains('is-open')) return;
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!nav.classList.contains('is-open')) document.body.classList.remove('no-scroll');
    setTimeout(() => { if (!modal.classList.contains('is-open')) modalContent.innerHTML = ''; }, 350);
    lastFocus?.focus?.({ preventScroll: true });
  };
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); toggleMenu(false); }
    if (e.key === 'Tab' && modal.classList.contains('is-open')) {
      const f = $$('button, [href], input, select, textarea', modal).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- Detalhes do veículo ---------- */
  function openDetail(id) {
    const c = CARS.find((x) => x.id === id); if (!c) return;
    const gallery = [c.img.replace('w=900', 'w=1400'), ...VIEWS.map((v) => view(c.img, v))];
    const fav = state.favs.has(c.id);
    const inst = pmt(c.price * 0.7, 0.0149, 48);
    openModal(`<div class="detail">
      <div class="gallery">
        <div class="gallery__main"><img id="gMain" src="${gallery[0]}" alt="${esc(c.brand + ' ' + c.model)}" data-tint="${c.tint}" data-label="${esc(c.brand)}" />
          <button class="gallery__nav gallery__nav--prev" data-g="-1" aria-label="Foto anterior">${ico('chevLeft')}</button>
          <button class="gallery__nav gallery__nav--next" data-g="1" aria-label="Próxima foto">${ico('chevRight')}</button>
          <span class="gallery__count" id="gCount">1 / ${gallery.length}</span></div>
        <div class="gallery__thumbs">${gallery.map((g, i) => `<button class="${i === 0 ? 'is-on' : ''}" data-gi="${i}" aria-label="Foto ${i + 1}"><img src="${g.replace(/w=\d+/, 'w=300')}" alt="" data-tint="${c.tint}" /></button>`).join('')}</div>
      </div>
      <div class="detail__info">
        <div><span class="detail__brand">${esc(c.brand)}</span><h3 id="modalTitle">${esc(c.model)}</h3><p class="detail__version">${esc(c.version)} · ${c.year}</p></div>
        <div class="detail__price">${brl(c.price)}<small>ou 48x de ${brl(inst)} com 30% de entrada*</small></div>
        <div class="specs">
          <div class="spec"><small>${ico('calendar')}Ano</small><b>${c.year}</b></div>
          <div class="spec"><small>${ico('gauge')}Km</small><b>${num(c.km)}</b></div>
          <div class="spec"><small>${ico('fuel')}Combustível</small><b>${esc(c.fuel)}</b></div>
          <div class="spec"><small>${ico('gear')}Câmbio</small><b>${esc(c.gear)}</b></div>
          <div class="spec"><small>${ico('bolt')}Potência</small><b>${c.hp} cv</b></div>
          <div class="spec"><small>${ico('palette')}Cor</small><b>${esc(c.color)}</b></div>
        </div>
        <div class="features">${c.features.map((f) => `<span>${ico('check')}${esc(f)}</span>`).join('')}</div>
        <div class="detail__actions">
          <button class="btn btn--red" data-act="td">Agendar test drive</button>
          <button class="btn btn--outline-light" data-act="sim">Simular parcelas</button>
          <a class="btn btn--whats" target="_blank" rel="noopener" href="${waLink(`Olá! Tenho interesse no ${c.brand} ${c.model} ${c.year} (${brl(c.price)}) anunciado no site da ${STORE.name}.`)}">${ico('whats')} Tenho interesse — WhatsApp</a>
        </div>
        <div class="detail__links">
          <button data-act="fav" class="${fav ? 'is-on' : ''}">${ico('heart')} <span>${fav ? 'Favoritado' : 'Favoritar'}</span></button>
          <button data-act="cmp">${ico('layers')} ${state.compare.includes(c.id) ? 'Na comparação' : 'Comparar'}</button>
          <button data-act="share">${ico('share')} Compartilhar</button>
        </div>
      </div></div>`);

    let gi = 0;
    const show = (i) => {
      gi = (i + gallery.length) % gallery.length;
      const m = $('#gMain'); m.dataset.fb = ''; m.src = gallery[gi];
      $('#gCount').textContent = `${gi + 1} / ${gallery.length}`;
      $$('[data-gi]', modalContent).forEach((b, k) => b.classList.toggle('is-on', k === gi));
    };
    modalContent.onclick = (e) => {
      const g = e.target.closest('[data-g]'); if (g) return show(gi + Number(g.dataset.g));
      const t = e.target.closest('[data-gi]'); if (t) return show(Number(t.dataset.gi));
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'td') openTestDrive(c.id);
      if (act === 'sim') { closeModal(); selectSimCar(c.id); setTimeout(() => document.getElementById('simulador').scrollIntoView({ behavior: 'smooth' }), 200); }
      if (act === 'fav') { toggleFav(c.id); const on = state.favs.has(c.id); a.classList.toggle('is-on', on); a.querySelector('span').textContent = on ? 'Favoritado' : 'Favoritar'; renderCars(); }
      if (act === 'cmp') { toggleCompare(c.id); a.innerHTML = `${ico('layers')} ${state.compare.includes(c.id) ? 'Na comparação' : 'Comparar'}`; renderCars(); }
      if (act === 'share') {
        const url = location.href.split('#')[0] + '#estoque';
        const text = `${c.brand} ${c.model} ${c.year} por ${brl(c.price)} na ${STORE.name}`;
        if (navigator.share) navigator.share({ title: STORE.name, text, url }).catch(() => {});
        else navigator.clipboard?.writeText(`${text} — ${url}`).then(() => toast('Link copiado para a área de transferência'), () => toast('Não foi possível copiar o link', 'err'));
      }
    };
    const onKey = (e) => { if (e.key === 'ArrowRight') show(gi + 1); if (e.key === 'ArrowLeft') show(gi - 1); };
    document.addEventListener('keydown', onKey);
    modalCleanup = () => { document.removeEventListener('keydown', onKey); modalContent.onclick = null; };
  }

  /* ---------- Comparação ---------- */
  function openCompare() {
    const list = state.compare.map((id) => CARS.find((c) => c.id === id));
    if (list.length < 2) return;
    const minP = Math.min(...list.map((c) => c.price)), minK = Math.min(...list.map((c) => c.km)), maxH = Math.max(...list.map((c) => c.hp)), maxY = Math.max(...list.map((c) => c.year));
    const row = (label, fn) => `<tr><th>${label}</th>${list.map((c) => `<td>${fn(c)}</td>`).join('')}</tr>`;
    openModal(`<div class="modal__pad"><h3 id="modalTitle">Comparar veículos</h3><p class="muted">Os melhores valores de cada item aparecem em verde.</p>
      <div class="compare-wrap"><table class="compare-table">
        <tr><th></th>${list.map((c) => `<td><img src="${c.img}" alt="" data-tint="${c.tint}" /><b>${esc(c.brand)} ${esc(c.model)}</b></td>`).join('')}</tr>
        ${row('Preço', (c) => `<span class="${c.price === minP ? 'best' : ''}">${brl(c.price)}</span>`)}
        ${row('Ano', (c) => `<span class="${c.year === maxY ? 'best' : ''}">${c.year}</span>`)}
        ${row('Quilometragem', (c) => `<span class="${c.km === minK ? 'best' : ''}">${num(c.km)} km</span>`)}
        ${row('Potência', (c) => `<span class="${c.hp === maxH ? 'best' : ''}">${c.hp} cv</span>`)}
        ${row('Categoria', (c) => esc(c.type))}
        ${row('Combustível', (c) => esc(c.fuel))}
        ${row('Câmbio', (c) => esc(c.gear))}
        ${row('Parcela (48x)', (c) => brl(pmt(c.price * 0.7, 0.0149, 48)))}
        ${row('', (c) => `<button class="btn btn--red btn--sm" data-view="${c.id}">Ver detalhes</button>`)}
      </table></div></div>`);
    modalContent.onclick = (e) => { const b = e.target.closest('[data-view]'); if (b) openDetail(b.dataset.view); };
    modalCleanup = () => { modalContent.onclick = null; };
  }

  /* ---------- Test drive ---------- */
  const dateOptions = () => {
    const out = []; const d = new Date(); d.setHours(0, 0, 0, 0);
    while (out.length < 10) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) out.push(new Date(d)); }
    return out;
  };
  const SLOTS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  function openTestDrive(carId) {
    const c = CARS.find((x) => x.id === carId) || null;
    const dates = dateOptions();
    openModal(`<div class="modal__pad">
      <h3 id="modalTitle">Agendar test drive</h3><p class="muted">Escolha o veículo, a data e o melhor horário. Confirmamos pelo WhatsApp.</p>
      <form class="form" id="tdForm" novalidate>
        <div id="tdSelected"></div>
        <label class="field"><span>Veículo *</span><select class="select select--dark" name="carro" required>
          <option value="">Selecione um veículo</option>${CARS.map((x) => `<option value="${x.id}" ${c && c.id === x.id ? 'selected' : ''}>${esc(x.brand)} ${esc(x.model)} — ${x.year}</option>`).join('')}</select></label>
        <label class="field"><span>Data *</span><select class="select select--dark" name="data" required>
          ${dates.map((d) => `<option value="${d.toISOString().slice(0, 10)}">${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</option>`).join('')}</select></label>
        <div class="field"><span>Horário *</span><div class="slots" id="tdSlots"></div></div>
        <div class="form__row">
          <label class="field"><span>Nome *</span><input class="input input--dark" name="nome" required placeholder="Seu nome" autocomplete="name" /></label>
          <label class="field"><span>WhatsApp *</span><input class="input input--dark" name="telefone" required data-mask="phone" placeholder="(11) 90000-0000" autocomplete="tel" /></label>
        </div>
        <label class="field"><span>E-mail</span><input class="input input--dark" type="email" name="email" placeholder="voce@email.com" autocomplete="email" /></label>
        <button class="btn btn--red btn--block" type="submit">Confirmar agendamento ${ico('calendar')}</button>
        <p class="fine">É necessário apresentar CNH válida no dia do test drive.</p>
      </form></div>`, 'sm');
    const form = $('#tdForm');
    let slot = '';
    const busy = store.get('bookings', []);
    const renderSlots = () => {
      const date = form.data.value, car = form.carro.value;
      // simula horários ocupados de forma determinística
      const seed = [...(date + car)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
      $('#tdSlots').innerHTML = SLOTS.map((s, i) => {
        const taken = (seed + i * 7) % 5 === 0 || busy.some((b) => b.data === date && b.horario === s && b.carro === car);
        return `<button type="button" data-slot="${s}" ${taken ? 'disabled title="Horário indisponível"' : ''} class="${slot === s && !taken ? 'is-on' : ''}">${s}</button>`;
      }).join('');
      if ($(`[data-slot="${slot}"]`, form)?.disabled) slot = '';
      const sel = CARS.find((x) => x.id === car);
      $('#tdSelected').innerHTML = sel ? `<div class="selected-car"><img src="${sel.img}" alt="" data-tint="${sel.tint}" /><div><b>${esc(sel.brand)} ${esc(sel.model)}</b><small>${sel.year} · ${num(sel.km)} km · ${brl(sel.price)}</small></div></div>` : '';
    };
    renderSlots();
    form.carro.addEventListener('change', renderSlots);
    form.data.addEventListener('change', renderSlots);
    $('#tdSlots').addEventListener('click', (e) => { const b = e.target.closest('[data-slot]'); if (!b || b.disabled) return; slot = b.dataset.slot; $$('[data-slot]', form).forEach((x) => x.classList.toggle('is-on', x === b)); });
    bindMasks(form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate(form)) return;
      if (!slot) { toast('Escolha um horário disponível', 'err'); return; }
      const data = Object.fromEntries(new FormData(form));
      const car = CARS.find((x) => x.id === data.carro);
      const when = new Date(data.data + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
      const prot = protocol();
      saveLead('testdrive', { ...data, horario: slot, protocolo: prot });
      busy.push({ data: data.data, horario: slot, carro: data.carro }); store.set('bookings', busy);
      success('Test drive pré-agendado!', `${esc(car.brand)} ${esc(car.model)} — ${when} às ${slot}. Envie a confirmação pelo WhatsApp para garantir seu horário.`, prot,
        waLink(`Olá! Quero confirmar meu test drive.\nProtocolo: ${prot}\nVeículo: ${car.brand} ${car.model} ${car.year}\nData: ${when} às ${slot}\nNome: ${data.nome}\nTelefone: ${data.telefone}`));
    });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-open-testdrive]'); if (b) { e.preventDefault(); toggleMenu(false); openTestDrive(); } });

  /* ---------- Sucesso ---------- */
  function success(title, text, prot, wa) {
    openModal(`<div class="success"><div class="success__ico">${ico('check')}</div>
      <h3 id="modalTitle">${title}</h3>${prot ? `<span class="protocol">Protocolo <b>${prot}</b></span>` : ''}<p>${text}</p>
      <div class="btns">${wa ? `<a class="btn btn--red" target="_blank" rel="noopener" href="${wa}">${ico('whats')} Enviar no WhatsApp</a>` : ''}<button class="btn btn--outline-light" data-close>Fechar</button></div></div>`, 'sm');
  }
  const saveLead = (kind, data) => { const leads = store.get('leads', []); leads.push({ kind, ...data, criadoEm: new Date().toISOString() }); store.set('leads', leads.slice(-100)); };

  /* ---------- Vídeo / tour ---------- */
  $('#openVideo').addEventListener('click', () => {
    const scenes = [
      { img: IMG.hero1, k: 'Showroom', t: 'Bem-vindo à META MOTORS' },
      { img: U('photo-1542362567-b07e54358753', 2000), k: 'Exclusividade', t: 'Superesportivos selecionados' },
      { img: IMG.hero2, k: 'Desempenho', t: 'Potência sob medida para você' },
      { img: U('photo-1555215695-3004980ad54e', 2000), k: 'Procedência', t: 'Veículos inspecionados em 150 itens' },
      { img: IMG.hero3, k: 'Agende já', t: 'Seu test drive está a um clique' },
    ];
    openModal(`<div class="tour" id="tour">${scenes.map((s, i) => `<div class="tour__slide ${i === 0 ? 'is-on' : ''}"><img src="${s.img}" alt="" data-tint="#27272a" /><div class="tour__cap"><small>${s.k}</small><h3>${s.t}</h3></div></div>`).join('')}
      <div class="tour__bar">${scenes.map((_, i) => `<span class="${i === 0 ? 'is-on' : ''}"></span>`).join('')}</div></div>`, 'video');
    let i = 0;
    const tick = setInterval(() => {
      i = (i + 1) % scenes.length;
      $$('.tour__slide', modalContent).forEach((s, k) => { s.classList.toggle('is-on', k === i); if (k === i) { const im = s.querySelector('img'); im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; } });
      $$('.tour__bar span', modalContent).forEach((s, k) => { s.className = k < i ? 'is-done' : k === i ? 'is-on' : ''; });
    }, 5000);
    modalCleanup = () => clearInterval(tick);
  });

  /* =========================================================
     SIMULADOR
     ========================================================= */
  const sim = { price: CARS[0].price, down: 30, term: 48, rate: 1.49 };
  const simCar = $('#simCar');
  simCar.innerHTML = CARS.map((c) => `<option value="${c.id}">${esc(c.brand)} ${esc(c.model)} — ${brl(c.price)}</option>`).join('') + '<option value="">Outro valor</option>';
  const setRangeFill = (el) => { const p = ((el.value - el.min) / (el.max - el.min)) * 100; el.style.setProperty('--p', p + '%'); };
  const renderSim = () => {
    const down = sim.price * (sim.down / 100);
    const financed = sim.price - down;
    const inst = pmt(financed, sim.rate / 100, sim.term);
    $('#simDownLabel').textContent = sim.down + '%';
    $('#simDownValue').textContent = brl(down);
    $('#simRateLabel').textContent = sim.rate.toFixed(2).replace('.', ',') + '% a.m.';
    $('#simInstallment').textContent = brl2(inst);
    $('#simTotal').textContent = `${sim.term}x · financiado ${brl(financed)} · total ${brl(inst * sim.term + down)}`;
    setRangeFill($('#simDown')); setRangeFill($('#simRate'));
  };
  const selectSimCar = (id) => {
    const c = CARS.find((x) => x.id === id);
    simCar.value = id;
    if (c) { sim.price = c.price; $('#simPrice').value = num(c.price); }
    renderSim();
  };
  simCar.addEventListener('change', () => { if (simCar.value) selectSimCar(simCar.value); else { $('#simPrice').focus(); $('#simPrice').select(); } });
  $('#simPrice').addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
    e.target.value = digits ? num(Number(digits)) : '';
    sim.price = Number(digits) || 0; simCar.value = ''; renderSim();
  });
  $('#simDown').addEventListener('input', (e) => { sim.down = Number(e.target.value); renderSim(); });
  $('#simRate').addEventListener('input', (e) => { sim.rate = Number(e.target.value); renderSim(); });
  $('#simTerm').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; sim.term = Number(b.dataset.m); $$('#simTerm button').forEach((x) => x.classList.toggle('is-on', x === b)); renderSim(); });
  $('#simRequest').addEventListener('click', () => {
    if (sim.price < 10000) { toast('Informe um valor de veículo válido', 'err'); return; }
    const c = CARS.find((x) => x.id === simCar.value);
    const inst = pmt(sim.price * (1 - sim.down / 100), sim.rate / 100, sim.term);
    openModal(`<div class="modal__pad"><h3 id="modalTitle">Solicitar aprovação de crédito</h3>
      <p class="muted">${c ? esc(c.brand + ' ' + c.model) + ' · ' : ''}${brl(sim.price)} · entrada de ${sim.down}% · ${sim.term}x de ${brl2(inst)}</p>
      <form class="form" id="credForm" novalidate>
        <div class="form__row">
          <label class="field"><span>Nome completo *</span><input class="input input--dark" name="nome" required autocomplete="name" /></label>
          <label class="field"><span>CPF *</span><input class="input input--dark" name="cpf" required data-mask="cpf" placeholder="000.000.000-00" inputmode="numeric" /></label>
        </div>
        <div class="form__row">
          <label class="field"><span>WhatsApp *</span><input class="input input--dark" name="telefone" required data-mask="phone" placeholder="(11) 90000-0000" autocomplete="tel" /></label>
          <label class="field"><span>Renda mensal</span><input class="input input--dark" name="renda" data-mask="money" placeholder="R$ 0" inputmode="numeric" /></label>
        </div>
        <label class="check"><input type="checkbox" name="lgpd" required /><span>Autorizo a consulta de crédito e o contato da META MOTORS, conforme a LGPD.</span></label>
        <button class="btn btn--red btn--block" type="submit">Enviar solicitação ${ico('send')}</button>
      </form></div>`, 'sm');
    const form = $('#credForm'); bindMasks(form);
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (!validate(form)) return;
      const data = Object.fromEntries(new FormData(form)); const prot = protocol();
      saveLead('financiamento', { nome: data.nome, telefone: data.telefone, valor: sim.price, entrada: sim.down, prazo: sim.term, protocolo: prot });
      success('Solicitação enviada!', 'Nossa equipe de crédito vai analisar seu perfil com os bancos parceiros e retorna em até 2 horas úteis.', prot,
        waLink(`Olá! Fiz uma simulação de financiamento.\nProtocolo: ${prot}\n${c ? `Veículo: ${c.brand} ${c.model}\n` : ''}Valor: ${brl(sim.price)}\nEntrada: ${sim.down}%\nPrazo: ${sim.term}x de ${brl2(inst)}\nNome: ${data.nome}`));
    });
  });
  selectSimCar(CARS[0].id);

  /* =========================================================
     FORMULÁRIOS
     ========================================================= */
  const masks = {
    phone: (v) => { const d = v.replace(/\D/g, '').slice(0, 11); if (d.length <= 2) return d ? `(${d}` : ''; if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`; if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`; return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`; },
    cpf: (v) => v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
    money: (v) => { const d = v.replace(/\D/g, '').slice(0, 8); return d ? 'R$ ' + num(Number(d)) : ''; },
  };
  function bindMasks(root) {
    $$('[data-mask]', root).forEach((el) => el.addEventListener('input', () => { el.value = masks[el.dataset.mask](el.value); }));
  }
  const validCPF = (cpf) => {
    const d = cpf.replace(/\D/g, ''); if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    const calc = (n) => { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
  };
  function validate(form) {
    let ok = true, msg = '';
    $$('input, select, textarea', form).forEach((el) => {
      let bad = false;
      if (el.type === 'checkbox') { bad = el.required && !el.checked; el.closest('.check')?.classList.toggle('is-invalid', bad); if (bad && !msg) msg = 'Aceite os termos para continuar'; }
      else {
        const v = el.value.trim();
        if (el.required && !v) bad = true;
        else if (v && el.dataset.mask === 'phone' && v.replace(/\D/g, '').length < 10) { bad = true; msg = msg || 'Informe um telefone válido com DDD'; }
        else if (v && el.dataset.mask === 'cpf' && !validCPF(v)) { bad = true; msg = msg || 'CPF inválido'; }
        else if (v && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { bad = true; msg = msg || 'Informe um e-mail válido'; }
        else if (el.name === 'ano' && v && (Number(v) < 1950 || Number(v) > new Date().getFullYear() + 1)) { bad = true; msg = msg || 'Ano inválido'; }
        el.classList.toggle('is-invalid', bad);
        if (bad) el.addEventListener('input', () => el.classList.remove('is-invalid'), { once: true });
      }
      if (bad) ok = false;
    });
    if (!ok) { toast(msg || 'Preencha os campos obrigatórios', 'err'); form.querySelector('.is-invalid, .check.is-invalid input')?.focus(); }
    return ok;
  }

  const tradeForm = $('#tradeForm');
  bindMasks(tradeForm);
  $('[name="km"]', tradeForm).addEventListener('input', (e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 7); e.target.value = d ? num(Number(d)) : ''; });
  $('[name="ano"]', tradeForm).addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
  tradeForm.addEventListener('submit', (e) => {
    e.preventDefault(); if (!validate(tradeForm)) return;
    const d = Object.fromEntries(new FormData(tradeForm)); const prot = protocol();
    saveLead('avaliacao', { ...d, protocolo: prot }); tradeForm.reset();
    success('Avaliação solicitada!', `Recebemos os dados do seu ${esc(d.modelo)} ${esc(d.ano)}. Um avaliador entrará em contato em até 2 horas úteis.`, prot,
      waLink(`Olá! Quero avaliar meu carro.\nProtocolo: ${prot}\nVeículo: ${d.modelo} ${d.ano}\nKm: ${d.km}\nNome: ${d.nome}`));
  });

  const contactForm = $('#contactForm');
  bindMasks(contactForm);
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault(); if (!validate(contactForm)) return;
    const d = Object.fromEntries(new FormData(contactForm)); const prot = protocol();
    saveLead('contato', { nome: d.nome, telefone: d.telefone, email: d.email, assunto: d.assunto, mensagem: d.mensagem, protocolo: prot }); contactForm.reset();
    success('Mensagem enviada!', `Obrigado, ${esc(d.nome.split(' ')[0])}! Responderemos em breve pelo WhatsApp ou e-mail.`, prot,
      waLink(`Olá! ${d.assunto}.\n${d.mensagem}\n— ${d.nome} (${d.telefone})`));
  });
  $('#openContact').addEventListener('click', () => { contactForm.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => contactForm.nome.focus({ preventScroll: true }), 600); });

  $('#newsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.target.querySelector('input');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) { toast('Informe um e-mail válido', 'err'); input.focus(); return; }
    const list = store.get('newsletter', []); if (!list.includes(input.value.trim())) list.push(input.value.trim()); store.set('newsletter', list);
    input.value = ''; toast('Inscrição confirmada! Fique de olho nas ofertas.');
  });

  const legal = (title, body) => openModal(`<div class="modal__pad"><h3 id="modalTitle">${title}</h3><div class="legal">${body}</div></div>`, 'sm');
  $('#privacyLink').addEventListener('click', (e) => { e.preventDefault(); legal('Política de privacidade', '<p>A META MOTORS utiliza os dados enviados nos formulários exclusivamente para retornar seu contato, agendar test drives e realizar simulações de crédito, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p><h4>Seus direitos</h4><p>Você pode solicitar acesso, correção ou exclusão dos seus dados a qualquer momento pelo e-mail ' + esc(STORE.email) + '.</p><h4>Armazenamento</h4><p>Preferências como favoritos ficam salvas apenas no seu navegador.</p>'); });
  $('#termsLink').addEventListener('click', (e) => { e.preventDefault(); legal('Termos de uso', '<p>Preços, condições e disponibilidade dos veículos estão sujeitos a alteração sem aviso prévio. Imagens meramente ilustrativas.</p><h4>Simulações</h4><p>As simulações de financiamento são estimativas e não constituem proposta de crédito. A aprovação depende da análise das instituições financeiras parceiras.</p>'); });

  /* =========================================================
     DEPOIMENTOS
     ========================================================= */
  const track = $('#testiTrack');
  track.innerHTML = TESTIMONIALS.map((t) => `<article class="review">
    <div class="review__who"><span class="avatar" style="background:${t.color}">${esc(t.name.split(' ').map((p) => p[0]).join('').slice(0, 2))}</span><div><b>${esc(t.name)}</b><small>${esc(t.car)}</small></div></div>
    <p>“${esc(t.text)}”</p><div class="stars">${ico('star').repeat(5)}</div></article>`).join('');
  let tIdx = 0, tTimer;
  const perView = () => (window.innerWidth <= 720 ? 1 : window.innerWidth <= 1100 ? 2 : 3);
  const goT = (i) => {
    const max = TESTIMONIALS.length - perView();
    tIdx = i > max ? 0 : i < 0 ? max : i;
    const card = track.children[0];
    const step = card.getBoundingClientRect().width + 18;
    track.style.transform = `translateX(${-tIdx * step}px)`;
    clearInterval(tTimer); tTimer = setInterval(() => goT(tIdx + 1), 6000);
  };
  $('#tPrev').addEventListener('click', () => goT(tIdx - 1));
  $('#tNext').addEventListener('click', () => goT(tIdx + 1));
  let sx = 0;
  track.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) goT(tIdx + (dx < 0 ? 1 : -1)); });
  window.addEventListener('resize', () => goT(tIdx));

  /* =========================================================
     FAQ
     ========================================================= */
  $('#faqList').innerHTML = FAQ.map(([q, a], i) => `<div class="acc ${i === 0 ? 'is-open' : ''}">
    <button class="acc__q" aria-expanded="${i === 0}" aria-controls="faq${i}">${esc(q)}<span class="acc__ico">${ico('plus')}</span></button>
    <div class="acc__a" id="faq${i}" role="region"><div><p>${esc(a)}</p></div></div></div>`).join('');
  $('#faqList').addEventListener('click', (e) => {
    const q = e.target.closest('.acc__q'); if (!q) return;
    const item = q.parentElement; const open = !item.classList.contains('is-open');
    $$('.acc', $('#faqList')).forEach((a) => { a.classList.remove('is-open'); a.querySelector('.acc__q').setAttribute('aria-expanded', 'false'); });
    if (open) { item.classList.add('is-open'); q.setAttribute('aria-expanded', 'true'); }
  });

  /* =========================================================
     CONTADORES + REVELAÇÃO
     ========================================================= */
  const runCount = (el) => {
    const target = Number(el.dataset.count), dec = Number(el.dataset.decimals || 0), suf = el.dataset.suffix || '';
    const fmt = (v) => el.dataset.format === 'k' ? Math.round(v / 1000) + ' mil' : v.toFixed(dec).replace('.', ',');
    const t0 = performance.now(), dur = 1600;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(target * e) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    if (en.target.dataset.count) runCount(en.target);
    io.unobserve(en.target);
  }), { threshold: 0.15 });
  $$('[data-count]').forEach((el) => io.observe(el));
  $$('.section__head, .why__text, .why__tiles, .s-card, .panel, .about__text, .stats, .testi__head, .faq > div:first-child, .acc, .contact__info, .form--card, .cta__inner').forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });

  /* ---------------- Inicialização ---------------- */
  paintIcons();
  updateFavBadge();
  renderCars();
  renderCompareBar();
  onScroll();
  requestAnimationFrame(() => goT(0));
})();
