import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { VISIBLE_FAQ_ITEMS } from '../utils/seo.ts';

interface LoginFaqSectionProps {
  isDedicatedFaqRoute?: boolean;
}

export const LoginFaqSection: React.FC<LoginFaqSectionProps> = ({ isDedicatedFaqRoute = false }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section
      id="faq-section"
      aria-labelledby="faq-section-heading"
      className="w-full py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EAE3D2] relative z-10 box-border"
    >
      <div className="w-full max-w-3xl mx-auto relative z-10 box-border">
        {/* Section Heading */}
        <div className="text-center mb-10 sm:mb-12">
          {isDedicatedFaqRoute ? (
            <h1 id="faq-section-heading" className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-stone-900 font-display">
              Questions, answered
            </h1>
          ) : (
            <h2 id="faq-section-heading" className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-stone-900 font-display">
              Questions, answered
            </h2>
          )}
          <p className="text-xs sm:text-sm text-stone-600 mt-2.5 max-w-md mx-auto leading-relaxed">
            Everything you need to know about our services, delivery times, and reseller platform.
          </p>
        </div>

        {/* Accordion List with subtle cream divider lines */}
        <div className="divide-y divide-[#EAE3D2] border-y border-[#EAE3D2]">
          {VISIBLE_FAQ_ITEMS.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div key={index} className="py-4 sm:py-5 transition-colors">
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full flex items-center justify-between text-left group cursor-pointer py-1"
                  aria-expanded={isOpen}
                >
                  <span
                    className={`text-sm sm:text-base font-bold text-stone-900 transition-colors group-hover:text-red-600 pr-4 ${
                      isOpen ? 'text-red-600' : ''
                    }`}
                  >
                    {faq.question}
                  </span>
                  <div
                    className={`p-1.5 rounded-xl transition-all flex-shrink-0 ${
                      isOpen
                        ? 'bg-red-50 text-red-600 shadow-xs'
                        : 'bg-[#F5F0E4] group-hover:bg-red-50 text-stone-500 group-hover:text-red-600'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-red-600' : ''
                      }`}
                    />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <p className="text-xs sm:text-sm text-stone-600 font-normal leading-relaxed pt-3 pb-1">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
