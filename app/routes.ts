import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("geo", "routes/geo.tsx"),
  route("history", "routes/history.tsx"),
] satisfies RouteConfig;
