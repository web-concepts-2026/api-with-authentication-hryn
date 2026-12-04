const API_URL = '/api/products';
const LIMIT = 10;

const products = document.getElementById('products');
const status = document.getElementById('status');
const prevBtn = document.querySelector('#pagination button:first-of-type');
const nextBtn = document.querySelector('#pagination button:last-of-type');
const pageInfo = document.querySelector('.page-info');

let currentPage = 1;

function loadProducts(page) {
  status.textContent = 'Loading...';
  prevBtn.disabled = true;
  nextBtn.disabled = true;

  apiFetch(API_URL + '?page=' + page + '&limit=' + LIMIT)
    .then(function (response) {
      if (response.ok === false) {
        throw new Error('Server error');
      }
      return response.json();
    })
    .then(function (json) {
      showProducts(json.data);
      updatePagination(json.pagination);
      status.textContent = '';
    })
    .catch(function (error) {
      // After a 401 the login form is already on screen.
      if (error.message === 'Unauthorized') {
        return;
      }

      console.log(error);
      status.textContent = '';
      showError();

      if (currentPage > 1) {
        prevBtn.disabled = false;
      }
      nextBtn.disabled = false;
    });
}

function clearProducts() {
  currentPage = 1;
  products.textContent = '';
  pageInfo.textContent = '';
  status.textContent = '';
  prevBtn.disabled = true;
  nextBtn.disabled = true;
}

function showProducts(list) {
  products.textContent = '';

  for (let i = 0; i < list.length; i++) {
    const p = list[i];

    const article = document.createElement('article');
    article.className = 'product';

    if (p.is_featured === 1) {
      article.classList.add('featured');
    }

    if (p.stock_quantity === 0) {
      article.classList.add('out-of-stock');
    }

    const image = document.createElement('div');
    image.className = 'product-image';

    if (p.is_featured === 1) {
      const featuredTag = document.createElement('span');
      featuredTag.className = 'tag';
      featuredTag.textContent = 'Featured';
      image.appendChild(featuredTag);
    }

    if (p.sale_price !== null) {
      const percent = Math.round((1 - p.sale_price / p.price) * 100);
      const saleTag = document.createElement('span');
      saleTag.className = 'tag tag-sale';
      saleTag.textContent = '-' + percent + '%';
      image.appendChild(saleTag);
    }

    if (p.stock_quantity === 0) {
      const soldTag = document.createElement('span');
      soldTag.className = 'tag tag-muted';
      soldTag.textContent = 'Sold out';
      image.appendChild(soldTag);
    }

    const body = document.createElement('div');
    body.className = 'product-body';

    const title = document.createElement('h2');
    title.className = 'product-title';
    title.textContent = p.name;

    const desc = document.createElement('p');
    desc.className = 'product-desc';
    desc.textContent = p.description;

    const meta = document.createElement('p');
    meta.className = 'product-meta';
    if (p.stock_quantity > 0) {
      meta.textContent = '★ ' + p.rating_average + ' (' + p.rating_count + ') · In stock: ' + p.stock_quantity;
    } else {
      meta.textContent = '★ ' + p.rating_average + ' (' + p.rating_count + ') · Out of stock';
    }

    const footer = document.createElement('div');
    footer.className = 'product-footer';

    const price = document.createElement('p');
    price.className = 'price';

    if (p.sale_price !== null) {
      const oldPrice = document.createElement('span');
      oldPrice.className = 'old-price';
      oldPrice.textContent = '$' + p.price.toFixed(2);

      const newPrice = document.createElement('span');
      newPrice.className = 'sale';
      newPrice.textContent = '$' + p.sale_price.toFixed(2);

      price.appendChild(oldPrice);
      price.appendChild(newPrice);
    } else {
      price.textContent = '$' + p.price.toFixed(2);
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-primary btn-sm';
    button.textContent = 'Add to cart';

    if (p.stock_quantity === 0) {
      button.disabled = true;
    }

    footer.appendChild(price);
    footer.appendChild(button);

    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(meta);
    body.appendChild(footer);
    article.appendChild(image);
    article.appendChild(body);

    products.appendChild(article);
  }
}

function showError() {
  products.textContent = '';

  const error = document.createElement('p');
  error.className = 'error';
  error.textContent = 'Failed to load products. Please try again later.';
  products.appendChild(error);
}

function updatePagination(pagination) {
  currentPage = pagination.page;
  pageInfo.textContent = 'Page ' + pagination.page + ' of ' + pagination.totalPages;

  if (pagination.hasPrev === false) {
    prevBtn.disabled = true;
  } else {
    prevBtn.disabled = false;
  }

  if (pagination.hasNext === false) {
    nextBtn.disabled = true;
  } else {
    nextBtn.disabled = false;
  }
}

prevBtn.addEventListener('click', function () {
  loadProducts(currentPage - 1);
});

nextBtn.addEventListener('click', function () {
  loadProducts(currentPage + 1);
});

renderAuthState();
