(() => {
  const modal = document.querySelector('#testimonial-modal');
  const avatar = modal.querySelector('#modal-img');
  document.querySelectorAll('.read-more-btn').forEach(button => {
    const card = button.closest('.testimonial-card');
    const name = card.querySelector('.volunteer-name').textContent;
    button.setAttribute('aria-label', 'Read full testimonial by ' + name);
    button.onclick = () => {
      const photo = card.querySelector('.card-image img');
      avatar.hidden = !photo;
      if (photo) avatar.src = photo.src;
      modal.querySelector('#modal-name').textContent = name;
      modal.querySelector('#modal-role-year').textContent = [
        card.querySelector('.volunteer-role').textContent,
        card.querySelector('.volunteer-year').textContent
      ].join(' | ');
      modal.querySelector('#modal-thought').textContent = card.querySelector('.volunteer-thought').textContent;
      button.focus({ preventScroll: true });
      modal.showModal();
      modal.querySelector('.modal-scroll-area').scrollTop = 0;
    };
  });
  modal.querySelector('.close-modal').onclick = () => modal.close();
  modal.onclick = event => { if (event.target === modal) modal.close(); };
})();
