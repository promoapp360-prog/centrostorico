import { Route, Switch } from "wouter";
import Menu from "./pages/Menu";
import AdminApp from "./admin/AdminApp";

export default function App() {
  return (
    <Switch>
      <Route path="/admin/:rest*" component={AdminApp} />
      <Route path="/admin" component={AdminApp} />
      <Route component={Menu} />
    </Switch>
  );
}
