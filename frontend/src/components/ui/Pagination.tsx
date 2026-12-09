import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  variant?: "default" | "purple";
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  variant = "default",
}: PaginationProps) => {
  if (totalPages <= 1) return null;

  const activeClass =
    variant === "purple"
      ? "bg-linear-to-r from-[#7C3AED] to-[#6D28D9] text-white shadow-md shadow-[#7C3AED]/25"
      : "bg-linear-to-r from-blue-600 via-cyan-500 to-teal-600 text-white shadow-md";
  const hoverClass =
    variant === "purple" ? "hover:bg-[#F5F3FF]" : "hover:bg-orange-50";
  const wrapClass =
    variant === "purple"
      ? "border-[#E9E4F7] shadow-[0_8px_24px_rgba(91,33,182,0.06)]"
      : "border-gray-100 shadow-sm";

  // "Unlimited" pages ke liye: sirf current page ke agay pichay ke 2 pages dikhayega
  const getPageNumbers = () => {
    const pages = [];
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div
      className={`mt-4 flex items-center justify-between rounded-2xl border bg-white px-4 py-4 ${wrapClass}`}
    >
      <div className="hidden sm:block">
        <p className="text-sm text-gray-600">
          Page <span className="font-bold text-gray-900">{currentPage}</span> of{" "}
          <span className="font-bold text-gray-900">{totalPages}</span>
        </p>
      </div>

      <div className="flex flex-1 items-center justify-between gap-2 sm:justify-end">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 ${hoverClass}`}
        >
          <ChevronLeft size={18} /> Prev
        </button>

        <div className="hidden gap-1 md:flex">
          {currentPage > 3 && (
            <button
              onClick={() => onPageChange(1)}
              className={`h-10 w-10 rounded-xl border text-sm ${hoverClass}`}
            >
              1
            </button>
          )}
          {currentPage > 4 && (
            <span className="self-center px-2 text-gray-400">...</span>
          )}

          {getPageNumbers().map((page) => (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={`h-10 w-10 rounded-xl text-sm font-bold transition-all ${
                currentPage === page
                  ? activeClass
                  : `border border-transparent text-gray-600 ${hoverClass}`
              }`}
            >
              {page}
            </button>
          ))}

          {currentPage < totalPages - 3 && (
            <span className="self-center px-2 text-gray-400">...</span>
          )}
          {currentPage < totalPages - 2 && (
            <button
              onClick={() => onPageChange(totalPages)}
              className={`h-10 w-10 rounded-xl border text-sm ${hoverClass}`}
            >
              {totalPages}
            </button>
          )}
        </div>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 ${hoverClass}`}
        >
          Next <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
