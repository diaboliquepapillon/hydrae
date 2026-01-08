// Main JavaScript for Hydrogen Water Bottle Theme

class CartDrawer extends HTMLElement {
  constructor() {
    super();
    this.drawer = this.querySelector('#cart-drawer');
    this.closeButton = this.querySelector('.drawer__close-button');
    this.addEventListener('keyup', (evt) => evt.code === 'Escape' && this.close());
    this.querySelectorAll('.drawer__close-button').forEach((closeButton) =>
      closeButton.addEventListener('click', this.close.bind(this))
    );
  }

  open() {
    this.drawer.classList.add('active');
    document.body.style.overflow = 'hidden';
    this.setAttribute('aria-hidden', false);
    this.focus();
  }

  close() {
    this.drawer.classList.remove('active');
    document.body.style.overflow = '';
    this.setAttribute('aria-hidden', true);
  }
}

customElements.define('cart-drawer', CartDrawer);

// Cart functionality
class CartItems extends HTMLElement {
  constructor() {
    super();
    this.cartDrawer = document.querySelector('cart-drawer');
    this.addEventListener('click', this.handleClick.bind(this));
  }

  handleClick(event) {
    const target = event.target.closest('cart-remove-button');
    if (!target) return;

    const index = target.dataset.index;
    this.updateQuantity(index, 0);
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
        id: 'cart-drawer',
        section: 'cart-drawer',
        selector: '.cart-drawer__items'
      },
      {
        id: 'cart-icon-bubble',
        section: 'cart-icon-bubble',
        selector: '.cart-count-bubble'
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

    this.cartDrawer?.open();
  }

  getSectionInnerHTML(html, selector) {
    return new DOMParser()
      .parseFromString(html, 'text/html')
      .querySelector(selector).innerHTML;
  }
}

customElements.define('cart-drawer-items', CartItems);

class CartRemoveButton extends HTMLElement {
  constructor() {
    super();
    this.addEventListener('click', (evt) => {
      evt.preventDefault();
      const cartItems = this.closest('cart-drawer-items') || this.closest('cart-items');
      cartItems.updateQuantity(this.dataset.index, 0);
    });
  }
}

customElements.define('cart-remove-button', CartRemoveButton);

// Quantity Input
class QuantityInput extends HTMLElement {
  constructor() {
    super();
    this.input = this.querySelector('input[type="number"]');
    this.changeEvent = new Event('change', { bubbles: true });

    this.querySelectorAll('button').forEach((button) =>
      button.addEventListener('click', this.onButtonClick.bind(this))
    );
  }

  onButtonClick(event) {
    event.preventDefault();
    const previousValue = this.input.value;

    event.target.name === 'plus' ? this.input.stepUp() : this.input.stepDown();

    if (previousValue !== this.input.value) {
      this.input.dispatchEvent(this.changeEvent);
    }
  }
}

customElements.define('quantity-input', QuantityInput);

// Product Form
class ProductForm extends HTMLElement {
  constructor() {
    super();
    this.form = this.querySelector('form');
    this.form.querySelector('[name=id]').disabled = false;
    this.cartDrawer = document.querySelector('cart-drawer');
    this.cartIcon = document.querySelector('#cart-icon-bubble');

    this.form.addEventListener('submit', this.onSubmitHandler.bind(this));
    this.cartDrawer?.addEventListener('keyup', (evt) => evt.code === 'Escape' && this.cartDrawer.close());
  }

  async onSubmitHandler(evt) {
    evt.preventDefault();
    const submitButton = this.querySelector('[type="submit"]');
    if (submitButton.classList.contains('loading')) return;

    this.handleErrorMessage();
    this.cartDrawer?.setActiveElement(document.activeElement);

    submitButton.classList.add('loading');
    submitButton.querySelector('.loading-overlay__spinner').classList.remove('hidden');

    const formData = new FormData(this.form);
    try {
      const response = await fetch(`${window.routes.cart_add_url}`, {
        method: 'POST',
        body: formData
      });

      const responseData = await response.json();

      if (responseData.status === 422) {
        throw new Error(responseData.description);
      }

      if (!response.ok) {
        throw new Error(response.statusText);
      }

      this.renderContents(responseData);
    } catch (error) {
      console.error(error);
      this.handleErrorMessage(error.message);
    } finally {
      submitButton.classList.remove('loading');
      submitButton.querySelector('.loading-overlay__spinner').classList.add('hidden');
    }
  }

  renderContents(parsedState) {
    this.getSectionsToRender().forEach((section => {
      const elementToReplace =
        document.getElementById(section.id).querySelector(section.selector) ||
        document.getElementById(section.id);
      elementToReplace.innerHTML =
        this.getSectionInnerHTML(parsedState.sections[section.section], section.selector);
    }));

    if (this.cartDrawer) {
      this.cartDrawer.open();
    } else {
      document.location.href = window.routes.cart_url;
    }
  }

  getSectionsToRender() {
    return [
      {
        id: 'cart-drawer',
        section: 'cart-drawer',
        selector: '.cart-drawer__items'
      },
      {
        id: 'cart-icon-bubble',
        section: 'cart-icon-bubble',
        selector: '.cart-count-bubble'
      }
    ];
  }

  getSectionInnerHTML(html, selector) {
    return new DOMParser()
      .parseFromString(html, 'text/html')
      .querySelector(selector).innerHTML;
  }

  handleErrorMessage(errorMessage = false) {
    this.errorMessageWrapper = this.errorMessageWrapper || this.querySelector('.product-form__error-message-wrapper');
    this.errorMessage = this.errorMessage || this.errorMessageWrapper.querySelector('.product-form__error-message');

    this.errorMessageWrapper.toggleAttribute('hidden', !errorMessage);

    if (errorMessage) {
      this.errorMessage.textContent = errorMessage;
    }
  }
}

customElements.define('product-form', ProductForm);

// Mobile Menu
class DetailsModal extends HTMLElement {
  constructor() {
    super();
    this.details = this.querySelector('details');
    this.summary = this.querySelector('summary');
    this.content = this.querySelector('.menu-drawer');

    this.summary.addEventListener('click', this.onSummaryClick.bind(this));
    this.querySelector('button[type="button"]').addEventListener('click', this.close.bind(this));
    this.summary.setAttribute('role', 'button');
    this.summary.setAttribute('aria-expanded', false);
  }

  onSummaryClick(event) {
    event.preventDefault();
    event.target.closest('details').hasAttribute('open')
      ? this.close()
      : this.open(event);
  }

  open() {
    setTimeout(() => {
      this.content.classList.add('menu-drawer--open');
    });
    this.content.addEventListener('transitionend', () => {
      this.summary.setAttribute('aria-expanded', true);
    }, { once: true });
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.content.classList.remove('menu-drawer--open');
    this.summary.setAttribute('aria-expanded', false);
    document.body.style.overflow = '';
    this.details.removeAttribute('open');
  }
}

customElements.define('details-modal', DetailsModal);

// Search Modal
class SearchModal extends HTMLElement {
  constructor() {
    super();
    this.input = this.querySelector('input[type="search"]');
    this.results = this.querySelector('.predictive-search');
    this.closeButton = this.querySelector('.search-modal__close-button');

    this.input.addEventListener('input', this.debounce((event) => {
      this.onChange(event);
    }, 300).bind(this));

    this.closeButton.addEventListener('click', this.close.bind(this));
  }

  onChange() {
    const searchTerm = this.input.value.trim();
    if (!searchTerm) {
      this.close();
      return;
    }

    this.getSearchResults(searchTerm);
  }

  async getSearchResults(searchTerm) {
    const response = await fetch(`${window.routes.predictive_search_url}?q=${encodeURIComponent(searchTerm)}&resources[type]=product&resources[limit]=4&section_id=predictive-search`);
    const text = await response.text();
    const resultsMarkup = new DOMParser().parseFromString(text, 'text/html').querySelector('#shopify-section-predictive-search').innerHTML;
    this.results.innerHTML = resultsMarkup;
  }

  close() {
    this.closest('.search-modal').classList.remove('active');
    document.body.style.overflow = '';
  }

  debounce(fn, wait) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }
}

customElements.define('search-modal', SearchModal);

// Open cart drawer when cart icon is clicked
document.addEventListener('DOMContentLoaded', () => {
  const cartIcon = document.querySelector('#cart-icon-bubble');
  const cartDrawer = document.querySelector('cart-drawer');

  if (cartIcon && cartDrawer) {
    cartIcon.addEventListener('click', (e) => {
      e.preventDefault();
      cartDrawer.open();
    });
  }
});

