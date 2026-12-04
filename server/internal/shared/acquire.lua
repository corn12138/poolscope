local t = redis.call('TIME')
local now = t[1] * 1000 + math.floor(t[2] / 1000)
local cached = redis.call('GET', KEYS[1]) or ''
if cached ~= '' then
  local ok, value = pcall(cjson.decode, cached)
  if not ok or type(value.at) ~= 'number' or value.at > now then
    return {'corrupt', '', tostring(now)}
  end
  if now - value.at < 30000 then return {'fresh', cached, tostring(now)} end
  if now - value.at > 300000 then cached = '' end
end
local failed = redis.call('GET', KEYS[3])
if failed then return {'failed', cached, tostring(now), failed} end
if redis.call('EXISTS', KEYS[2]) == 1 then return {'wait', cached, tostring(now)} end
redis.call('ZREMRANGEBYSCORE', KEYS[4], '-inf', now - 60000)
redis.call('ZREMRANGEBYSCORE', KEYS[5], '-inf', now)
if redis.call('ZCARD', KEYS[4]) >= 20 or redis.call('ZCARD', KEYS[5]) >= 8 then
  return {'limited', cached, tostring(now)}
end
-- The lease and both budgets are reserved atomically before any upstream call.
redis.call('SET', KEYS[2], ARGV[1], 'PX', 10000)
redis.call('ZADD', KEYS[4], now, ARGV[1])
redis.call('PEXPIRE', KEYS[4], 60000)
redis.call('ZADD', KEYS[5], now + 10000, ARGV[1])
redis.call('PEXPIRE', KEYS[5], 10000)
return {'load', cached, tostring(now)}
