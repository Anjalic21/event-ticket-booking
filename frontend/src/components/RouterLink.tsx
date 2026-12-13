import { Link, useInRouterContext, type LinkProps } from "react-router-dom";

export function RouterLink({ to, ...props }: LinkProps) {
  const inRouter = useInRouterContext();

  if (inRouter) {
    return <Link to={to} {...props} />;
  }

  const href =
    typeof to === "string" ? to : (to.pathname ?? "/");

  return <a href={href} {...props} />;
}
