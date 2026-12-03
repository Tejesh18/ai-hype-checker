# CloudFront in front of the private bucket. The site on GitHub Pages
# fetches public/data.json from here. Requests outside public/ get a 403
# because the bucket policy only lets CloudFront read that prefix.

resource "aws_cloudfront_origin_access_control" "data" {
  name                              = "${local.name}-data"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# CORS on every response. The AWS-managed SimpleCORS policy left some cached
# copies of data.json without Access-Control-Allow-Origin, so the browser blocked
# the site's fetch and it silently fell back to the bundled snapshot. This policy
# overrides whatever the origin or cache returns.
resource "aws_cloudfront_response_headers_policy" "cors" {
  name    = "${local.name}-cors"
  comment = "Let the GitHub Pages site read public/data.json"

  cors_config {
    access_control_allow_credentials = false
    access_control_allow_headers { items = ["*"] }
    access_control_allow_methods { items = ["GET", "HEAD", "OPTIONS"] }
    access_control_allow_origins { items = ["https://tejesh18.github.io"] }
    access_control_max_age_sec = 600
    origin_override            = true
  }
}

resource "aws_cloudfront_distribution" "site_data" {
  enabled         = true
  comment         = "AI Hype Checker site data"
  price_class     = "PriceClass_100" # US/Canada/Europe edges only; cheapest
  is_ipv6_enabled = true

  origin {
    origin_id                = "data"
    domain_name              = aws_s3_bucket.data.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.data.id
  }

  default_cache_behavior {
    target_origin_id       = "data"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true
    # CachingOptimized (AWS managed; honors the 5-minute Cache-Control the
    # scorer sets on data.json) plus our own CORS policy above.
    cache_policy_id            = "658327ea-f89d-4fab-a63d-7e88639e58f6"
    response_headers_policy_id = aws_cloudfront_response_headers_policy.cors.id
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}
