#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <thread>
#include <vector>
using namespace std;
struct Call {
  int s, a, d, p, q;
};
struct Event {
  int t, k, j;
  bool operator<(const Event &b) const { return t < b.t; }
};
struct Leg {
  int k, i, j, walk;
};
struct Label {
  int t = 99999, n = 0, w = 0;
  array<Leg, 3> path{};
};
using Link = pair<int, int>;
int O, D, S, N;
vector<vector<Link>> access, finish;
vector<vector<Call>> trips;
vector<vector<Event>> deps;
vector<int> weight, work;
double speed;
int day, extra, offset, step;
struct Result {
  int board, walk, school, deadline, jobs, feet;
};
vector<vector<Result>> output;
struct Router {
  vector<Label> ready, exitAt, dest;
  vector<int> available, exits, visited;
  Router() : ready(S), exitAt(S), dest(D) {}
  void arrive(int i, Label &r, int walk) {
    if (dest[i].t <= r.t + walk)
      return;
    if (dest[i].t == 99999)
      visited.push_back(i);
    dest[i] = r;
    dest[i].t += walk;
    dest[i].w = walk;
  }
  void board(int i, Label &r, int walk) {
    if (ready[i].t <= r.t + walk)
      return;
    if (ready[i].t == 99999)
      available.push_back(i);
    ready[i] = r;
    ready[i].t += walk;
    ready[i].w = walk;
  }
  Result query(int o, int start, bool trace) {
    Label home;
    home.t = start;
    for (auto [i, w] : finish[o])
      arrive(i, home, w);
    for (auto [i, w] : access[o])
      board(i, home, w);
    int end = max(start + 2700, 28800), best = 99999, walk = 0;
    for (int round = 0; round < 3; round++) {
      for (int s : available) {
        auto &list = deps[s];
        Label &r = ready[s];
        auto first = lower_bound(list.begin(), list.end(), Event{r.t, 0, 0});
        if (round == 0 && first != list.end() &&
            (first->t < best || (first->t == best && r.w < walk))) {
          best = first->t;
          walk = r.w;
        }
        for (auto it = first; it != list.end() && it->t <= end; it++) {
          auto &v = trips[it->k];
          for (int j = it->j + 1; j < (int)v.size() && v[j].a <= end; j++) {
            auto c = v[j];
            if (!c.q || exitAt[c.s].t <= c.a)
              continue;
            if (exitAt[c.s].t == 99999)
              exits.push_back(c.s);
            auto &l = exitAt[c.s];
            l = r;
            l.t = c.a;
            l.path[l.n++] = {it->k, it->j, j, r.w};
          }
        }
      }
      for (int s : available)
        ready[s].t = 99999;
      available.clear();
      for (int s : exits) {
        auto &r = exitAt[s];
        for (auto [i, w] : finish[O + s])
          arrive(i, r, w);
        if (round < 2)
          for (auto [i, w] : access[O + s])
            board(i, r, w);
        r.t = 99999;
      }
      exits.clear();
    }
    Result res{best <= start + 900 ? best - start : -1, walk, 0, 0, 0, 0};
    for (int i : visited) {
      Label &l = dest[i];
      if (i < 34) {
        if (l.t <= start + 1800)
          res.school++;
        if (l.t <= 28800)
          res.deadline = 1;
        if (trace && l.t <= end) {
          printf("%d %d %d %d %d", o, start, i, l.t, l.w);
          for (int j = 0; j < l.n; j++) {
            auto b = l.path[j];
            printf(" %d %d %d %d", b.k, b.i, b.j, b.walk);
          }
          puts("");
        }
      } else if (l.t <= start + 2700) {
        res.jobs += work[i - 34];
        if (!l.n)
          res.feet += work[i - 34];
      }
      l.t = 99999;
    }
    visited.clear();
    return res;
  }
};
int main(int argc, char **argv) {
  if (argc < 7)
    return 1;
  day = atoi(argv[1]);
  extra = atoi(argv[2]);
  offset = atoi(argv[3]);
  step = atoi(argv[4]);
  speed = atof(argv[5]);
  int mode = atoi(argv[6]);
  FILE *f = fopen("counts", "r");
  fscanf(f, "%d%d%d%d", &O, &D, &S, &N);
  access.resize(O + S);
  finish.resize(O + S);
  deps.resize(S);
  map<Link, int> rules;
  int a, b, m;
  f = fopen("rules", "r");
  while (fscanf(f, "%d%d%d", &a, &b, &m) == 3)
    rules[{a, b}] = m;
  weight.resize(O);
  work.resize(D - 34);
  f = fopen("weights", "r");
  for (auto &i : weight)
    fscanf(f, "%d", &i);
  for (auto &i : work)
    fscanf(f, "%d", &i);
  double dist;
  f = fopen("links", "r");
  while (fscanf(f, "%d%d%lf", &a, &b, &dist) == 3) {
    int w = ceil(dist / speed);
    if (a >= O)
      a -= D;
    if (b < O + D) {
      if (w <= (a < O ? 2700 : 720))
        finish[a].push_back({b - O, w});
    } else if (w <= (a < O ? 720 : 480)) {
      b -= O + D;
      if (a >= O) {
        auto it = rules.find({a - O, b});
        w = max(w, it == rules.end() ? 60 : it->second);
      }
      access[a].push_back({b, w});
    }
  }
  f = fopen("trips", "r");
  int mask, n;
  while (fscanf(f, "%d%d", &mask, &n) == 2) {
    vector<Call> v(n);
    for (auto &c : v)
      fscanf(f, "%d%d%d%d%d", &c.s, &c.a, &c.d, &c.p, &c.q);
    if (!(day & mask))
      v.clear();
    trips.push_back(std::move(v));
  }
  if (extra >= 0) {
    trips.push_back(trips.at(extra));
    if (trips.back().empty())
      return 2;
    for (auto &c : trips.back()) {
      c.a += offset;
      c.d += offset;
    }
  }
  for (int k = 0; k < (int)trips.size(); k++) {
    const auto &calls = trips[k];
    int lastDrop = static_cast<int>(calls.size()) - 1;
    while (lastDrop >= 0 && !calls[lastDrop].q)
      --lastDrop;
    for (int j = 0; j < lastDrop; ++j) {
      auto c = calls[j];
      if (c.p)
        deps[c.s].push_back({c.d, k, j});
    }
  }
  for (auto &v : deps)
    stable_sort(v.begin(), v.end());
  vector<int> ids;
  if (mode == 0) {
    for (int i = 0; i < O; i++)
      if (weight[i])
        ids.push_back(i);
  } else {
    int id;
    while (scanf("%d", &id) == 1)
      ids.push_back(id);
  }
  output.resize(O);
  atomic<int> next{0};
  auto run = [&]() {
    Router r;
    while (true) {
      int j = next++;
      if (j >= (int)ids.size())
        break;
      int o = ids[j];
      for (int t = 23400; t < 30600; t += step)
        output[o].push_back(r.query(o, t, mode == 2));
    }
  };
  if (mode == 2) {
    run();
    return 0;
  }
  vector<thread> workers;
  const int count = step == 60 ? 6 : 3;
  for (int j = 1; j < count; ++j) workers.emplace_back(run);
  run();
  for (auto &worker : workers) worker.join();
  for (int o : ids)
    for (auto r : output[o])
      printf("%d %d %d %d %d %d %d\n", o, r.board, r.walk, r.school, r.deadline,
             r.jobs, r.feet);
}
