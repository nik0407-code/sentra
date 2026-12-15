import { useCallback, useMemo, useState } from 'react';
import { AlertCircle, BookOpen, Calendar, RefreshCw, Video } from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import awarenessService from '../../services/awarenessService';
import { AWARENESS_CATEGORIES } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import FilterDropdown from '../../components/FilterDropdown';
import EmptyState from '../../components/EmptyState';
import { SkeletonCard } from '../../components/Loading';

export default function AwarenessHub() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetcher = useCallback(async () => {
    const res = await awarenessService.getAllAwareness();
    return res?.awarenessPosts || [];
  }, []);

  const { data: posts, loading, error, reload } = useFetchData(fetcher, {
    initialData: [],
    errorMessage: 'Failed to load awareness resources.',
  });

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesSearch =
        !q ||
        post.title?.toLowerCase().includes(q) ||
        post.description?.toLowerCase().includes(q) ||
        post.category?.toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || post.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [posts, search, categoryFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Safety Awareness Hub"
        subtitle="Watch official safety briefings and prevention guides published by campus administrators."
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search awareness resources..."
        />
        <FilterDropdown
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={AWARENESS_CATEGORIES}
          allLabel="All Categories"
        />
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
          <p className="mt-2 text-sm font-semibold text-[#14243A]">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={posts.length === 0 ? 'No awareness resources published yet' : 'No matching resources'}
          description={
            posts.length === 0
              ? 'Campus administrators have not posted safety awareness videos yet.'
              : 'Try a different search keyword or clear the category filter.'
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredPosts.map((post) => (
            <article
              key={post._id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="bg-[#14243A]">
                {post.videoUrl ? (
                  <video
                    controls
                    preload="metadata"
                    src={post.videoUrl}
                    className="aspect-video w-full object-cover"
                  >
                    Your browser does not support embedded videos.
                  </video>
                ) : (
                  <div className="flex aspect-video items-center justify-center text-slate-400">
                    <Video className="h-8 w-8" />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#2563EB]">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(post.createdAt)}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-[#14243A]">{post.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                    {post.description}
                  </p>
                </div>

                {post.createdBy?.name && (
                  <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
                    Published by{' '}
                    <span className="font-semibold text-[#14243A]">{post.createdBy.name}</span>
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
