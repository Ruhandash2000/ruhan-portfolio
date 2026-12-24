import { motion } from 'motion/react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function Reveal({ children, delay = 0, y = 18, className = '' }) {
  return (
    <motion.div
      className={className || undefined}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.62, delay, ease: EDITORIAL_EASE }}
    >
      {children}
    </motion.div>
  );
}
