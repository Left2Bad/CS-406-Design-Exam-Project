'use strict';

document.documentElement.classList.add('js');

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    if (menuButton.getClientRects().length) menuButton.focus();
  }
});

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const productDialog = document.querySelector('#product-dialog');
if (productDialog) {
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-kind]')];
  const count = document.querySelector('#catalog-count');

  for (const filter of filters) {
    filter.addEventListener('click', () => {
      filters.forEach((button) => button.setAttribute('aria-pressed', String(button === filter)));
      for (const card of cards) {
        card.hidden = filter.dataset.filter !== 'Все' && card.dataset.kind !== filter.dataset.filter;
      }
      count.textContent = `Найдено: ${cards.filter((card) => !card.hidden).length}`;
    });
  }

  function showProduct(button) {
    const source = button.querySelector('img');
    const image = document.querySelector('#detail-image');
    image.src = source.src;
    image.alt = source.alt;
    document.querySelector('#detail-name').textContent = button.dataset.name;
    document.querySelector('#detail-meta').textContent = button.dataset.meta;
    document.querySelector('#detail-desc').textContent = button.dataset.desc;
    productDialog.showModal();
  }

  const buttons = [...document.querySelectorAll('button.product')];
  for (const button of buttons) button.addEventListener('click', () => showProduct(button));

  productDialog.addEventListener('click', (event) => {
    if (event.target !== productDialog) return;
    const box = productDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) productDialog.close();
  });

  const pin = new URLSearchParams(location.search).get('pin');
  if (pin) {
    const button = buttons.find((item) => item.querySelector('img').getAttribute('src') === `assets/${pin}.webp`);
    if (button) {
      button.focus({ preventScroll: true });
      showProduct(button);
    }
  }
}

const studio = document.querySelector('#studio-form');
if (studio) {
  const canvas = document.querySelector('#badge');
  const ctx = canvas.getContext('2d');
  const status = document.querySelector('#studio-status');
  const upload = document.querySelector('#upload-art');
  const removeImage = document.querySelector('#remove-image');
  const fileName = document.querySelector('#file-name');
  let artwork = null;
  let pendingImage = 0;

  function circle(x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }

  function drawMotive(motive, centerY, ink) {
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';

    if (motive === 'planet') {
      circle(360, centerY, 69);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(360, centerY, 116, 34, -.44, 0, Math.PI * 2);
      ctx.stroke();
      circle(466, centerY - 97, 9);
      ctx.fill();
    }

    if (motive === 'star') {
      ctx.beginPath();
      for (let index = 0; index < 8; index++) {
        const angle = index * Math.PI / 4 - Math.PI / 2;
        const radius = index % 2 === 0 ? 116 : 38;
        const x = 360 + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    if (motive === 'smile') {
      for (const x of [314, 406]) {
        circle(x, centerY - 28, 14);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(360, centerY + 8, 64, 49, 0, 0, Math.PI);
      ctx.stroke();
    }
  }

  function renderBadge() {
    const color = studio.elements.color.value;
    const ink = color === '#252139' ? '#fff0db' : '#371e22';
    const label = studio.elements.inscription.value.trim();
    const motive = studio.elements.motive.value;
    canvas.setAttribute('aria-label', label ? `Предпросмотр значка с надписью «${label}»` : 'Предпросмотр значка');
    ctx.clearRect(0, 0, 720, 720);
    ctx.save();
    circle(360, 360, 321);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 720, 720);

    if (artwork) {
      const scale = Math.max(642 / artwork.naturalWidth, 642 / artwork.naturalHeight);
      const width = artwork.naturalWidth * scale;
      const height = artwork.naturalHeight * scale;
      ctx.drawImage(artwork, 360 - width / 2, 360 - height / 2, width, height);
    } else {
      drawMotive(motive, label ? 302 : 360, ink);
    }

    const gloss = ctx.createLinearGradient(140, 58, 610, 670);
    gloss.addColorStop(0, '#ffffffa3');
    gloss.addColorStop(.35, '#ffffff06');
    gloss.addColorStop(.74, '#00000000');
    gloss.addColorStop(1, '#00000071');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, 720, 720);
    circle(360, 360, 317);
    ctx.strokeStyle = '#40262755';
    ctx.lineWidth = 8;
    ctx.stroke();

    if (label) {
      ctx.font = '700 54px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (artwork) {
        const width = Math.min(ctx.measureText(label).width + 40, 520);
        ctx.fillStyle = '#301f26d9';
        ctx.beginPath();
        ctx.roundRect(360 - width / 2, 409, width, 82, 40);
        ctx.fill();
      }
      ctx.fillStyle = artwork ? '#fff8f0' : ink;
      ctx.fillText(label, 360, motive === 'none' && !artwork ? 360 : 450, 480);
    }

    ctx.restore();
  }

  function clearArtwork() {
    pendingImage++;
    artwork = null;
    upload.value = '';
    fileName.textContent = 'Файл не выбран';
    studio.elements.motive.disabled = false;
    removeImage.hidden = true;
    status.textContent = '';
    renderBadge();
  }

  upload.addEventListener('change', () => {
    const file = upload.files[0];
    if (!file) return;
    const sequence = ++pendingImage;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      upload.value = '';
      status.textContent = 'Выбери PNG, JPEG или WebP размером до 8 МБ.';
      return;
    }

    const url = URL.createObjectURL(file);
    const picture = new Image();
    picture.src = url;
    picture.decode().then(() => {
      if (sequence !== pendingImage) return;
      artwork = picture;
      fileName.textContent = file.name;
      studio.elements.motive.disabled = true;
      removeImage.hidden = false;
      status.textContent = 'Изображение добавлено.';
      renderBadge();
    }).catch(() => {
      if (sequence !== pendingImage) return;
      upload.value = '';
      status.textContent = 'Изображение не удалось открыть.';
    }).finally(() => URL.revokeObjectURL(url));
  });

  studio.addEventListener('input', renderBadge);
  studio.addEventListener('reset', () => queueMicrotask(clearArtwork));
  removeImage.addEventListener('click', clearArtwork);
  studio.addEventListener('submit', (event) => {
    event.preventDefault();
    canvas.toBlob((blob) => {
      if (!blob) {
        status.textContent = 'PNG не удалось создать. Попробуй ещё раз.';
        return;
      }
      downloadFile(blob, 'pin-planet-design.png');
      status.textContent = 'PNG готов к скачиванию.';
    }, 'image/png');
  });
  renderBadge();
  document.fonts.load('700 54px Nunito').then(renderBadge).catch(() => {});
}

const feedback = document.querySelector('#feedback');
if (feedback) {
  const name = feedback.elements.name;
  const message = feedback.elements.message;
  const status = document.querySelector('#feedback-status');
  const actions = feedback.querySelector('.feedback-actions');
  const emailDraft = document.querySelector('#email-draft');
  const downloadDraft = document.querySelector('#download-draft');
  let draft = '';

  feedback.addEventListener('input', () => {
    name.setCustomValidity('');
    message.setCustomValidity('');
    actions.hidden = true;
    status.textContent = '';
  });

  feedback.addEventListener('submit', (event) => {
    event.preventDefault();
    name.setCustomValidity(name.value.trim().length < 2 ? 'Укажи имя длиной от двух символов.' : '');
    message.setCustomValidity(message.value.trim().length < 10 ? 'Напиши сообщение длиной от десяти символов.' : '');
    if (!feedback.reportValidity()) return;

    const subject = `Pin Planet — ${feedback.elements.topic.value}`;
    draft = `Имя: ${name.value.trim()}\r\nEmail: ${feedback.elements.email.value.trim()}\r\n\r\n${message.value.trim()}`;
    emailDraft.href = `mailto:support@pin-planet.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;
    actions.hidden = false;
    status.textContent = 'Письмо подготовлено.';
  });

  downloadDraft.addEventListener('click', () => downloadFile(
    new Blob([draft], { type: 'text/plain;charset=utf-8' }), 'pin-planet-feedback.txt'
  ));
}
