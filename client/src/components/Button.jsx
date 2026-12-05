import './ui.css';

// variant: primary | secondary | ghost | danger | success    size: md | sm
export default function Button({ variant = 'primary', size = 'md', block = false, className = '', ...props }) {
  const classes = ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', block && 'btn-block', className]
    .filter(Boolean)
    .join(' ');
  return <button type="button" className={classes} {...props} />;
}