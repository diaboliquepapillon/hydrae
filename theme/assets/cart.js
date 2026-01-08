// Cart page JavaScript

class CartItems extends HTMLElement {
  constructor() {
    super();
    this.cartItems = this.querySelector('[id^="CartItem-"]');
    this.addEventListener('change', this.onQuantityChange.bind(this));
    this.addEventListener('click', this.onClick.bind(this));
  }

  onQuantityChange(event) {
    if (event.target.name !== 'updates[]') return;
    this.updateQuantity(event.target.dataset.index, event.target.value);
  }

  onClick(event) {
    const target = event.target.closest('cart-remove-button');
    if (!target) return;
    this.updateQuantity(target.dataset.index, 0);
  }

  async updateQuantity(line, quantity) {
    const response = await fetch(`${window.routes.cart_change_url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        line,
        quantity,
        sections: this.getSectionsToRender().map((section) => section.section),
        sections_url: window.location.pathname
      })
    });

    const json = await response.json();
    this.renderContents(json);
  }

  getSectionsToRender() {
    return [
      {
        id: 'main-cart-items',
        section: 'main-cart-items',
        selector: '.js-contents'
      },
      {
        id: 'main-cart-footer',
        section: 'cart-footer',
        selector: '.js-contents'
      }
    ];
  }

  renderContents(parsedState) {
    this.getSectionsToRender().forEach((section => {
      const elementToReplace =
        document.getElementById(section.id).querySelector(section.selector) ||
        document.getElementById(section.id);
      elementToReplace.innerHTML =
        this.getSectionInnerHTML(parsedState.sections[section.section], section.selector);
    }));
  }

  getSectionInnerHTML(html, selector) {
    return new DOMParser()
      .parseFromString(html, 'text/html')
      .querySelector(selector).innerHTML;
  }
}

customElements.define('cart-items', CartItems);

