update public.currencies
set decimal_places = case
  when code in (
    'AFN','ALL','BIF','CLP','DJF','GNF','IQD','IRR','ISK','JPY','KMF','KPW','KRW',
    'LAK','LBP','MGA','MMK','PYG','RSD','RWF','SOS','SYP','UGX','VND','VUV',
    'XAF','XOF','XPF','YER'
  ) then 0
  when code in ('BHD','JOD','KWD','LYD','OMR','TND') then 3
  else 2
end;
