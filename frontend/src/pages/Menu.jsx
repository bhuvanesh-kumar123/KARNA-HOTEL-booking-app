import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useCart } from '../context/CartContext';
import FoodCard from '../components/FoodCard';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/Spinner';

const dietOptions = [
  { value: '', label: 'All dishes' },
  { value: 'veg', label: 'Vegetarian' },
  { value: 'nonveg', label: 'Non-Vegetarian' },
];

const sortOptions = [
  { value: '', label: 'Recommended' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest' },
];

const Menu = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const diet = searchParams.get('diet') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '';
  const search = searchParams.get('search') || '';
  const page = Number(searchParams.get('page') || 1);
  const [searchInput, setSearchInput] = useState(search);

  const updateParam = useCallback(
    (key, value) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.data.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (diet === 'veg') params.set('isVeg', 'true');
    if (diet === 'nonveg') params.set('isVeg', 'false');
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);
    if (search) params.set('search', search);
    params.set('page', page);
    params.set('limit', '12');

    api
      .get(`/products?${params.toString()}`)
      .then(({ data }) => {
        setProducts(data.data.products);
        setPagination(data.data.pagination);
      })
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoading(false));
  }, [diet, category, sort, search, page]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === category),
    [categories, category]
  );

  const handleAdd = async (product) => {
    setAddingId(product._id);
    try {
      await addItem(product._id);
    } catch (error) {
      if (error.code === 'AUTH_REQUIRED') {
        toast.error('Please log in to start your order');
        navigate('/login', { state: { from: { pathname: `/menu` } } });
      } else toast.error(apiError(error));
    } finally {
      setAddingId(null);
    }
  };

  const onSearch = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <div>
      <PageHeader
        title={activeCategory ? activeCategory.name : 'Our Menu'}
        subtitle={
          activeCategory?.description ||
          'Browse the complete KARNA HOTEL menu — vegetarian and non-vegetarian dishes, cooked to order with heirloom spices.'
        }
        breadcrumb={[{ label: 'Menu' }]}
      />

      <div className="container-x py-10">
        {/* Filter bar */}
        <div className="mb-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {dietOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => updateParam('diet', option.value)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  diet === option.value
                    ? 'bg-maroon-900 text-cream shadow-soft'
                    : 'bg-white text-ink/70 hover:bg-maroon-50'
                }`}
              >
                {option.label}
              </button>
            ))}
            <span className="mx-1 hidden h-6 w-px bg-black/10 sm:block" />
            <form onSubmit={onSearch} className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search dishes…"
                className="input py-2.5 pl-9 pr-9"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateParam('search', '');
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="input w-auto py-2.5"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="btn-outline btn-sm lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          {/* Sidebar categories */}
          <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}>
            <div className="card sticky top-24 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold">
                  <Filter className="h-4 w-4" /> Categories
                </h3>
                {(diet || category || sort || search) && (
                  <button type="button" onClick={clearFilters} className="text-xs text-maroon-700 hover:underline">
                    Clear
                  </button>
                )}
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => updateParam('category', '')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                    !category ? 'bg-maroon-900 text-cream' : 'hover:bg-maroon-50'
                  }`}
                >
                  All dishes
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => updateParam('category', cat.slug)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                      category === cat.slug ? 'bg-maroon-900 text-cream' : 'hover:bg-maroon-50'
                    }`}
                  >
                    {cat.name}
                    <span
                      className={`h-2 w-2 rounded-full ${
                        cat.type === 'veg' ? 'bg-emerald-500' : cat.type === 'non_veg' ? 'bg-red-500' : 'bg-gold-500'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Grid */}
          <div>
            <div className="mb-4 flex items-center justify-between text-sm text-ink/50">
              <p>
                Showing <span className="font-semibold text-ink">{pagination.total}</span> dishes
                {search && ` for “${search}”`}
              </p>
              {pagination.pages > 1 && (
                <p>
                  Page {pagination.page} of {pagination.pages}
                </p>
              )}
            </div>

            {loading ? (
              <Spinner label="Loading the menu…" />
            ) : products.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No dishes match your filters"
                description="Try a different category, diet preference or search term."
                actionLabel="Clear filters"
                onAction={clearFilters}
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <FoodCard
                    key={product._id}
                    product={product}
                    onAdd={handleAdd}
                    adding={addingId === product._id}
                  />
                ))}
              </div>
            )}

            {pagination.pages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParam('page', String(page - 1))}
                  className="btn-outline btn-sm"
                >
                  Previous
                </button>
                {Array.from({ length: pagination.pages }).slice(0, 7).map((_, i) => {
                  const n = i + 1;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateParam('page', String(n))}
                      className={`grid h-9 w-9 place-items-center rounded-full text-sm ${
                        page === n ? 'bg-maroon-900 text-cream' : 'bg-white text-ink/60 hover:bg-maroon-50'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={page >= pagination.pages}
                  onClick={() => updateParam('page', String(page + 1))}
                  className="btn-outline btn-sm"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Menu;
