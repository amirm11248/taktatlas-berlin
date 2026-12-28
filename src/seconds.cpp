// Independent replay: each bit is a second midpoint or a sampled instant.
// No interval merging, inversion or gap pruning from the Python kernel.
#include <bitset>
#include <cassert>
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;
using Bits=bitset<7200>;
using Links=vector<pair<int,int>>;
int main(){
 ios::sync_with_stdio(false);cin.tie(nullptr);
 int N,S,G,C;
 cin>>N>>S>>G>>C;
 vector<int> p(N),fixed(N);
 vector<Links> links(N),calls(G);
 vector<vector<int>> dep(S),times(G);
 for(int i=0;i<N;i++){
  int n;cin>>p[i]>>n; links[i].resize(n);
  for(auto &[s,m]:links[i])cin>>s>>m;
 }
 for(auto &v:dep){int n;cin>>n;v.resize(n);for(int &d:v)cin>>d;}
 for(int j=0;j<G;j++){
  int n,k;cin>>n>>k;calls[j].resize(n);times[j].resize(k);
  for(auto &[s,d]:calls[j])cin>>s>>d;
  for(int &t:times[j])cin>>t;
 }
 for(int z=0;z<C;z++){
  int v,T,start,grid,offset;cin>>v>>T>>start>>grid>>offset;
  int step=max(1,grid),count=7200/step;
  vector<Bits> base(N),extra(N);
  vector<Links> inv(S);
  Bits all;all.set();
  auto add=[&](Bits &bits,int d,int w){
   // first cell whose midpoint (grid: instant) can board, exclusive upper index
   int left=max(0,d-start-offset-T+step-1)/step;
   int right=min(count,(d-start-offset-w)/step+(grid?1:0));
   if(grid && d-start-offset<w)return;
   if(right>left)bits|=(all>>(7200-right+left))<<left;
  };
  for(int i=0;i<N;i++){
   for(auto [s,m]:links[i]){
    int w=(m+v*100-1)/(v*100);
    if(w>720 || w>T)continue;
    for(int d:dep[s])add(base[i],d,w);
    if(base[i].count()==count)break;
   }
   int n=base[i].count();cout<<n<<' ';
   if(!z)fixed[i]=n;
   if(n<count)for(auto [s,m]:links[i]){
    int w=(m+v*100-1)/(v*100);
    if(w<=720 && w<=T)inv[s].push_back({i,w});
   }
  }
  cout<<'\n';
  vector<int> changed;
  for(int j=0;j<G;j++)for(int t:times[j]){
   for(auto [s,d]:calls[j])for(auto [i,w]:inv[s]){
    Bits b; add(b,d+t,w); b &= ~base[i];
    if(b.none())continue;
    if(extra[i].none())changed.push_back(i);
    extra[i]|=b;
   }
   long long a[7]={};
   for(int i:changed){
    long long n=extra[i].count(),q=n*p[i];
    a[0]+=p[i];a[1]+=q;
    if(fixed[i]<5760){a[2]+=q;a[3]+=p[i];}
    if(n>=60)a[4]+=p[i];
    if(fixed[i]<5040)a[5]+=q;
    if(fixed[i]<6480)a[6]+=q;
    extra[i].reset();
   }
   changed.clear();
   for(auto n:a)cout<<n<<' ';
   cout<<'\n';
  }
 }
 assert(cin);
}
