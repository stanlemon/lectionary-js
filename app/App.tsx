import "@fontsource-variable/ysabeau-office/wght.css";
import "@fontsource-variable/ysabeau-office/wght-italic.css";
import "./App.css";

import { createRoot } from "react-dom/client";
import { Redirect, Route, Router, Switch } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";

import { createLocalDate } from "../lib/date";
import Calendar from "./Calendar";
import ChurchYear from "./ChurchYear";
import Day from "./Day";
import { LectionaryProvider } from "./LectionaryContext";
import { getLastView, YEAR_VIEW } from "./lastView";
import { SiteFooter, SiteHeader } from "./SiteHeader";

function Home() {
  const today = new Date();
  return getLastView() === YEAR_VIEW ? (
    <Redirect replace to="/church-year" />
  ) : (
    <Calendar year={today.getFullYear()} month={today.getMonth() + 1} />
  );
}

export function App() {
  const today = new Date();

  return (
    <LectionaryProvider>
      <Router hook={useHashLocation}>
        <SiteHeader />
        <Switch>
          <Route path="/church-year/:year?/:month?/:day?">
            {({ year, month, day }) => (
              <ChurchYear
                date={
                  year && month && day
                    ? createLocalDate(year, month, day)
                    : today
                }
              />
            )}
          </Route>
          <Route path="/:year/:month/">
            {({ month, year }) => <Calendar year={year} month={month} />}
          </Route>
          <Route path="/:year/:month/:day/">
            {({ month, year, day }) => (
              <Day year={year} month={month} day={day} />
            )}
          </Route>
          <Route path="/today">
            <Day
              year={today.getFullYear()}
              month={today.getMonth() + 1}
              day={today.getDate()}
            />
          </Route>
          <Route>
            <Home />
          </Route>
        </Switch>
        <SiteFooter />
      </Router>
    </LectionaryProvider>
  );
}

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(<App />);
}
