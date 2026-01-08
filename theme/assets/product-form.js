// Product form JavaScript

class ProductForm extends HTMLElement {
  constructor() {
    super();
    this.form = this.querySelector('form');
    this.form.querySelector('[name=id]').disabled = false;
    this.cartDrawer = document.querySelector('cart-drawer');
    this.cartIcon = document.querySelector('#cart-icon-bubble');

    this.form.addEventListener('submit', this.onSubmitHandler.bind(this));
    
    // Handle variant changes
    const variantSelects = this.form.querySelectorAll('select[name^="options"]');
    variantSelects.forEach(select => {
      select.addEventListener('change', this.onVariantChange.bind(this));
    });
  }

  onVariantChange() {
    const formData = new FormData(this.form);
    const selectedOptions = Array.from(formData.entries()).filter(([key]) => key.startsWith('options['));
    
    // Find matching variant
    const productData = JSON.parse(document.getElementById(`ProductJson-${this.form.dataset.productId}`).textContent);
    const selectedVariant = productData.variants.find(variant => {
      return selectedOptions.every(([key, value]) => {
        const optionIndex = parseInt(key.match(/\[(\d+)\]/)[1]);
        return variant.options[optionIndex] === value;
      });
    });

    if (selectedVariant) {
      this.form.querySelector('[name=id]').value = selectedVariant.id;
      this.updatePrice(selectedVariant);
      this.updateAvailability(selectedVariant);
    }
  }

  updatePrice(variant) {
    const priceElement = this.querySelector('.product-form__price');
    if (priceElement && variant) {
      const price = new Intl.NumberFormat(document.documentElement.lang, {
        style: 'currency',
        currency: window.Shopify?.currency?.active || 'USD'
      }).format(variant.price / 100);
      priceElement.textContent = price;
    }
  }

  updateAvailability(variant) {
    const submitButton = this.form.querySelector('[type="submit"]');
    if (variant.available) {
      submitButton.disabled = false;
      submitButton.textContent = 'Add to cart';
    } else {
      submitButton.disabled = true;
      submitButton.textContent = 'Sold out';
    }
  }

  async onSubmitHandler(evt) {
    evt.preventDefault();
    const submitButton = this.querySelector('[type="submit"]');
    if (submitButton.classList.contains('loading')) return;

    this.handleErrorMessage();
    this.cartDrawer?.setActiveElement(document.activeElement);

    submitButton.classList.add('loading');
    const spinner = submitButton.querySelector('.loading-overlay__spinner');
    if (spinner) spinner.classList.remove('hidden');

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
      if (spinner) spinner.classList.add('hidden');
    }
  }

  renderContents(parsedState) {
    this.getSectionsToRender().forEach((section => {
      const elementToReplace =
        document.getElementById(section.id)?.querySelector(section.selector) ||
        document.getElementById(section.id);
      if (elementToReplace) {
        elementToReplace.innerHTML =
          this.getSectionInnerHTML(parsedState.sections[section.section], section.selector);
      }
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
      .querySelector(selector)?.innerHTML || '';
  }

  handleErrorMessage(errorMessage = false) {
    this.errorMessageWrapper = this.errorMessageWrapper || this.querySelector('.product-form__error-message-wrapper');
    if (!this.errorMessageWrapper) return;
    
    this.errorMessage = this.errorMessage || this.errorMessageWrapper.querySelector('.product-form__error-message');

    this.errorMessageWrapper.toggleAttribute('hidden', !errorMessage);

    if (errorMessage && this.errorMessage) {
      this.errorMessage.textContent = errorMessage;
    }
  }
}

customElements.define('product-form', ProductForm);

