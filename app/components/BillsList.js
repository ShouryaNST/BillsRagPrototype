"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  FileText,
  Calendar,
  Tag,
  ArrowRight,
  ExternalLink,
  Database,
  Loader2,
} from "lucide-react";
import ChatInterface from "./ChatInterface";

export default function BillsListUI() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [totalBills, setTotalBills] = useState(0);
  const [searchTimeout, setSearchTimeout] = useState(null);
  
  const observerRef = useRef();
  const lastBillElementRef = useRef();

  // Fetch bills from API
  const fetchBills = useCallback(async (page = 1, search = "", reset = false) => {
    try {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(search && { search })
      });

      const res = await fetch(`/api/bills?${params}`);
      const data = await res.json();
      
      if (reset || page === 1) {
        setBills(data.bills || []);
      } else {
        setBills(prev => [...prev, ...(data.bills || [])]);
      }
      
      setHasNextPage(data.pagination?.hasNextPage || false);
      setTotalBills(data.pagination?.totalBills || 0);
      setCurrentPage(data.pagination?.currentPage || 1);
      
    } catch (err) {
      console.error("Failed to fetch bills:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchBills(1, searchTerm, true);
  }, []);

  // Handle search with debouncing
  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    const timeout = setTimeout(() => {
      setCurrentPage(1);
      fetchBills(1, searchTerm, true);
    }, 500);

    setSearchTimeout(timeout);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [searchTerm, fetchBills]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const lastEntry = entries[0];
        if (lastEntry.isIntersecting && hasNextPage && !loadingMore && !loading) {
          const nextPage = currentPage + 1;
          fetchBills(nextPage, searchTerm, false);
        }
      },
      { threshold: 0.1 }
    );

    if (lastBillElementRef.current) {
      observerRef.current.observe(lastBillElementRef.current);
    }

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [bills, hasNextPage, loadingMore, loading, currentPage, searchTerm, fetchBills]);

  const openPRSIndia = () => {
    window.open("https://prsindia.org/billtrack/", "_blank");
  };

  // Loading skeleton component
  const LoadingSkeleton = () => (
    <div className="space-y-4">
      {[...Array(5)].map((_, idx) => (
        <div key={idx} className="glass-card p-6">
          <div className="flex items-start justify-between animate-pulse">
            <div className="flex-1">
              <div className="h-6 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 shimmer rounded-md mb-3 w-3/4"></div>
              <div className="h-4 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 shimmer rounded-md mb-2 w-full"></div>
              <div className="h-3 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 shimmer rounded-md w-1/4"></div>
            </div>
            <div className="w-8 h-8 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 shimmer rounded-lg"></div>
          </div>
        </div>
      ))}
    </div>
  );

  // Load more indicator
  const LoadMoreIndicator = () => (
    <div className="flex justify-center items-center py-8">
      <div className="flex items-center space-x-2 text-slate-600">
        <Loader2 size={20} className="animate-spin" />
        <span className="text-sm">Loading more bills...</span>
      </div>
    </div>
  );

  return (
    <div className="flex-1 bg-gradient-to-b from-white/80 to-slate-50/60 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-slate-200/50 bg-gradient-to-r from-white/90 to-slate-50/80">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-[#B20F38] to-[#8A0C2D] rounded-xl flex items-center justify-center glow">
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-slate-800 text-xl font-bold text-gradient">
                Rashtram Tracker
              </h2>
              <p className="text-slate-600 text-sm">
                Track and analyze parliamentary bills
              </p>
            </div>
          </div>

          {/* Data Source Info */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-slate-600 text-sm">
              <Database size={16} />
              <span>PRS India Data</span>
              {totalBills > 0 && (
                <span className="text-xs bg-slate-200 px-2 py-1 rounded-full">
                  {totalBills} bills
                </span>
              )}
            </div>
            <button
              className="btn-secondary flex items-center space-x-2 px-3 py-2 text-sm"
              onClick={openPRSIndia}
            >
              <ExternalLink size={16} />
              <span>PRS India</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500"
          />
          <input
            type="text"
            placeholder="Search bills by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/80 border border-slate-300/50 rounded-xl pl-12 pr-4 py-3 text-slate-800 placeholder-slate-500 focus:outline-none focus:border-[#B20F38]/50 focus:ring-2 focus:ring-[#B20F38]/20 transition-all duration-300"
          />
          {searchTerm && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
              <Loader2 size={16} className="text-slate-400 animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Bills List */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <LoadingSkeleton />
        ) : bills.length === 0 ? (
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg">No bills found</p>
            <p className="text-slate-500 text-sm">
              {searchTerm ? "Try adjusting your search terms" : "Loading bills..."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {bills.map((bill, idx) => (
              <div
                key={`${bill.id}-${idx}`}
                ref={idx === bills.length - 1 ? lastBillElementRef : null}
                className="fade-in-up"
              >
                <Link
                  href={{
                    pathname: "../chat",
                    query: { pdf: bill.pdf },
                  }}
                  target="_blank"
                  className="block"
                >
                  <div className="glass-card p-6 hover-lift cursor-pointer group border border-slate-200/50 transition-all duration-300">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        {/* Bill Title */}
                        <h3 className="text-slate-800 font-bold text-lg mb-2 group-hover:text-[#B20F38] transition-colors">
                          {bill.title}
                        </h3>

                        {/* Bill Link */}
                        <p className="text-slate-600 text-sm leading-relaxed break-all mb-2">
                          {bill.link}
                        </p>
                        
                        {/* PDF Status */}
                        {bill.pdf ? (
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            <span className="text-xs text-green-600 font-medium">PDF Available</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                            <span className="text-xs text-gray-500">PDF Not Available</span>
                          </div>
                        )}
                      </div>

                      {/* Action Arrow */}
                      <div className="w-8 h-8 bg-gradient-to-r from-[#B20F38]/20 to-[#8A0C2D]/20 rounded-lg flex items-center justify-center group-hover:from-[#B20F38]/30 group-hover:to-[#8A0C2D]/30 transition-all duration-200">
                        <ArrowRight
                          size={16}
                          className="text-[#B20F38] group-hover:translate-x-1 transition-transform"
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
            
            {/* Load More Indicator */}
            {loadingMore && <LoadMoreIndicator />}
            
            {/* End of List Message */}
            {!hasNextPage && bills.length > 0 && (
              <div className="text-center py-8">
                <div className="inline-flex items-center space-x-2 text-slate-500 text-sm">
                  <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
                  <span>You've reached the end of the list</span>
                  <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
